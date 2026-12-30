"""The Fusion add-in against a stand-in for Fusion's API. Run with `npm run test:cad`."""

import base64
import json
import math
import os
import sys
import tempfile
import types
import unittest
from unittest import mock

HERE = os.path.dirname(os.path.abspath(__file__))


class Matrix:
    def setWithArray(self, values):
        self.values = values


class Point:
    def __init__(self, at):
        self.at = at

    def distanceTo(self, other):
        return math.dist(self.at, other.at)


def fake_adsk():
    """Only what the add-in subclasses or names; each test supplies the rest."""

    class Handler:
        pass

    core = types.ModuleType("adsk.core")
    for name in (
        "HTMLEventHandler",
        "NavigationEventHandler",
        "CustomEventHandler",
        "CommandCreatedEventHandler",
        "CommandEventHandler",
    ):
        setattr(core, name, Handler)
    core.Matrix3D = types.SimpleNamespace(create=Matrix)
    core.Point3D = types.SimpleNamespace(create=lambda *at: Point(at))
    core.Application = mock.Mock()
    core.PaletteDockingStates = mock.Mock()

    class Cast:
        @staticmethod
        def cast(value):
            return value

    fusion = types.ModuleType("adsk.fusion")
    fusion.Design = Cast
    fusion.Component = Cast
    fusion.DesignIntentTypes = types.SimpleNamespace(
        PartDesignIntentType=0, AssemblyDesignIntentType=1, HybridDesignIntentType=2
    )
    adsk = types.ModuleType("adsk")
    adsk.core, adsk.fusion = core, fusion
    return {"adsk": adsk, "adsk.core": core, "adsk.fusion": fusion}


sys.modules.update(fake_adsk())
sys.path.insert(0, os.path.join(HERE, "FRCDesignApp"))
sys.dont_write_bytecode = True

import FRCDesignApp as add_in  # noqa: E402


class Attributes:
    def __init__(self, design, parent):
        self.design, self.parent, self.items = design, parent, {}

    def itemByName(self, group, name):
        return self.items.get((group, name))

    def add(self, group, name, value):
        attribute = types.SimpleNamespace(value=value, parent=self.parent)
        self.items[group, name] = attribute
        self.design.attributes.append(attribute)


class Face:
    """A square of 2 cm, level with one height."""

    def __init__(self, height):
        self.height = height
        self.evaluator = self

    def getParameterAtPoint(self, point):
        return True, point.at[:2]

    def isParameterOnFace(self, parameter):
        return all(abs(value) <= 1 for value in parameter)

    def getPointAtParameter(self, parameter):
        return True, Point((*parameter, self.height))


class Decals:
    def __init__(self):
        self.added = []

    def createInput(self, path, faces, _point):
        with open(path, "rb") as file:
            return types.SimpleNamespace(image=file.read(), faces=faces)

    def add(self, options):
        self.added.append(options)
        return options


class Body:
    def __init__(self, volume, density):
        self.volume = volume
        self.material = Material("Steel", density)
        self.appearance = "Red"
        self.faces = [Face(0), Face(1), Face(1.5)]


class Material:
    """As Fusion does, a new material brings its own appearance; density is in kg/m^3."""

    def __init__(self, name, density):
        self.name = name
        self.density = types.SimpleNamespace(value=density)
        self.materialProperties = self

    def itemById(self, _id):
        return self.density


class Component:
    def __init__(self, design, volume=0):
        self.name = self.partNumber = self.description = ""
        self.attributes = Attributes(design, self)
        self.occurrences = Occurrences()
        self.decals = Decals()
        self.bRepBodies = [Body(volume, 7850)] if volume else []

    @property
    def physicalProperties(self):
        volume = sum(body.volume for body in self.bRepBodies)
        mass = sum(
            body.volume * body.material.density.value / 1e6
            for body in self.bRepBodies
        )
        return types.SimpleNamespace(volume=volume, mass=mass)


class Occurrences:
    def __init__(self):
        self.items = []

    @property
    def count(self):
        return len(self.items)

    def item(self, index):
        return self.items[index]

    def addExistingComponent(self, component, _transform):
        self.items.append(types.SimpleNamespace(component=component))
        return self.items[-1]


class Materials:
    def __init__(self):
        self.items = {}

    def itemByName(self, name):
        return self.items.get(name)

    def addByCopy(self, material, name):
        self.items[name] = Material(name, material.density.value)
        return self.items[name]


class Design:
    def __init__(self):
        self.attributes = []
        self.materials = Materials()
        self.designIntent = 2
        self.rootComponent = Component(self)
        self.activeComponent = self.rootComponent

    def findAttributes(self, _group, _name):
        return self.attributes


class Fusion:
    """An app with one design open, whose importer makes one part of 2 cm^3."""

    def __init__(self):
        self.design = Design()
        self.imported = []
        self.answers = []
        self.fired = []
        self.volumes = [2]
        self.importManager = self
        self.userInterface = mock.MagicMock()
        palette = self.userInterface.palettes.itemById.return_value
        palette.sendInfoToHTML = lambda _action, data: self.answers.append(
            json.loads(data)
        )
        self.activeDocument = types.SimpleNamespace(products=self)

    def itemByProductType(self, _type):
        return self.design

    def createSTEPImportOptions(self, path):
        return types.SimpleNamespace(path=path)

    def importToTarget(self, options, target):
        with open(options.path, encoding="utf-8") as file:
            self.imported.append((os.path.basename(options.path), file.read()))
        for volume in self.volumes:
            target.occurrences.addExistingComponent(
                Component(self.design, volume), None
            )
        return True

    def fireCustomEvent(self, _event, info):
        self.fired.append(info)

    def log(self, _message):
        pass


PART = {
    "name": 'Bearing 1/2" hex',
    "vendor": "WCP",
    "partNumber": "WCP-0027",
    "material": "Steel",
    "url": "https://wcproducts.com/bearing",
    "mass": 0.012,
}


class AddInTest(unittest.TestCase):
    def setUp(self):
        self.app = Fusion()
        add_in.arriving.clear()

    def send(self, message_id="1", file_key="abc", chunks=("ISO-", "10303"), decals=()):
        messages = [
            {
                "type": "insert",
                "id": message_id,
                "fileKey": file_key,
                "part": PART,
                "chunks": len(chunks),
                "decalChunks": len(decals),
            },
            *(
                {"type": "decals", "id": message_id, "index": index, "text": text}
                for index, text in enumerate(decals)
            ),
            *(
                {"type": "step", "id": message_id, "index": index, "text": text}
                for index, text in enumerate(chunks)
            ),
        ]
        for message in messages:
            add_in.receive(self.app, json.dumps(message))
        while self.app.fired:
            add_in.insert_and_answer(self.app, self.app.fired.pop())

    def test_imports_a_part_as_the_page_describes_it(self):
        self.send()

        self.assertEqual(self.app.answers, [{"type": "inserted", "id": "1"}])
        self.assertEqual(
            self.app.imported, [("Bearing 1 2 hex.step", "ISO-10303")]
        )
        component = self.app.design.rootComponent.occurrences.item(0).component
        self.assertEqual(component.name, PART["name"])
        self.assertEqual(component.partNumber, "WCP-0027")
        self.assertAlmostEqual(component.physicalProperties.mass, 0.012)
        self.assertEqual(component.bRepBodies[0].appearance, "Red")

    def test_puts_each_decal_on_its_own_face(self):
        decals = [
            {
                "image": base64.b64encode(image).decode(),
                "point": point,
                "transform": list(range(16)),
            }
            for image, point in [
                (b"top", [0.5, 0, 1.0001]),
                (b"nowhere", [5, 0, 1]),
                (b"bottom", [0, 0, 0]),
            ]
        ]
        text = json.dumps(decals)
        self.send(decals=(text[:50], text[50:]))

        component = self.app.design.rootComponent.occurrences.item(0).component
        added = component.decals.added
        self.assertEqual([decal.image for decal in added], [b"top", b"bottom"])
        self.assertEqual([decal.faces[0].height for decal in added], [1, 0])
        self.assertEqual(added[0].transform.values, list(range(16)))
        self.assertFalse(added[0].isChainFaces)
        self.assertEqual(
            self.app.answers,
            [
                {
                    "type": "inserted",
                    "id": "1",
                    "decalProblem": "No face is where it goes.",
                }
            ],
        )

    def test_waits_for_the_whole_file(self):
        add_in.receive(
            self.app,
            json.dumps(
                {"type": "insert", "id": "1", "fileKey": "a", "part": PART, "chunks": 2}
            ),
        )
        add_in.receive(
            self.app,
            json.dumps({"type": "step", "id": "1", "index": 1, "text": "late"}),
        )
        self.assertEqual(self.app.fired, [])

    def test_reuses_a_part_it_already_made(self):
        self.send("1", "abc")
        self.send("2", "abc")
        self.send("3", "other")

        self.assertEqual(len(self.app.imported), 2)
        occurrences = self.app.design.rootComponent.occurrences
        self.assertIs(occurrences.item(0).component, occurrences.item(1).component)
        self.assertEqual(occurrences.count, 3)

    def test_inserts_into_the_component_being_edited_but_never_into_a_part(self):
        design = self.app.design
        design.activeComponent = Component(design)
        self.send("1", "abc")
        self.assertEqual(design.activeComponent.occurrences.count, 1)

        design.activeComponent = design.activeComponent.occurrences.item(0).component
        self.send("2", "other")
        self.assertEqual(design.rootComponent.occurrences.count, 1)

    def test_keeps_its_own_material_when_the_density_wont_change(self):
        fixed_density = mock.patch.object(
            Material, "itemById", lambda _self, _id: types.SimpleNamespace(value=1)
        )
        with fixed_density:
            self.send()
        component = self.app.design.rootComponent.occurrences.item(0).component
        self.assertEqual(component.bRepBodies[0].material.name, "Steel")
        self.assertEqual(self.app.answers[0]["type"], "inserted")

    def test_says_why_it_cant_insert(self):
        self.app.design.designIntent = 0
        self.send("1")
        self.app.design = None
        self.send("2")
        self.app.design = Design()
        self.app.volumes = []
        self.send("3")

        self.assertEqual(
            [answer["problem"] for answer in self.app.answers],
            ["part-design", "no-document", "failed"],
        )

    def test_keeps_its_id_and_replaces_a_broken_one(self):
        with tempfile.TemporaryDirectory() as folder, mock.patch.object(
            add_in, "data_folder", lambda: folder
        ):
            first = add_in.install_id()
            self.assertEqual(add_in.install_id(), first)
            with open(
                os.path.join(folder, "fusion-install-id"), "w", encoding="utf-8"
            ) as file:
                file.write("nonsense")
            self.assertNotEqual(add_in.install_id(), first)

    def test_opens_only_the_app_in_the_palette(self):
        with mock.patch.dict(
            os.environ, {"FRCDESIGN_APP_ORIGIN": "https://app.frcdesign.org/"}
        ):
            self.assertTrue(add_in.is_app_url("https://app.frcdesign.org/fusion"))
            self.assertFalse(
                add_in.is_app_url("https://app.frcdesign.org.example.com/")
            )
        with mock.patch.object(add_in.webbrowser, "open") as opened:
            add_in.open_externally("file:///etc/passwd")
            opened.assert_not_called()

    def test_starts_and_stops(self):
        add_in.adsk.core.Application.get.return_value = app = mock.MagicMock()
        app.userInterface.palettes.itemById.return_value = None
        add_in.run(None)
        app.userInterface.messageBox.assert_not_called()
        with mock.patch.object(add_in, "app_origin", lambda: "https://a.test"):
            with mock.patch.object(add_in, "install_id", lambda: "the-id"):
                add_in.show_palette(app)
        url = app.userInterface.palettes.add.call_args.args[2]
        self.assertEqual(url, "https://a.test/fusion?install=the-id")
        add_in.stop(None)
        self.assertEqual(add_in.handlers, [])


if __name__ == "__main__":
    unittest.main()
