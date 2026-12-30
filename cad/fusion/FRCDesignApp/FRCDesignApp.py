"""The FRCDesignApp in Fusion: shows the app in a palette, and imports the parts it sends.

What the page and this say to each other is in src/frontend/features/cad/bridge.ts.
"""

import base64
import json
import os
import re
import sys
import tempfile
import traceback
import uuid
import webbrowser
from urllib.parse import urlsplit

import adsk.core
import adsk.fusion

NAME = "FRCDesignApp"
COMMAND_ID = "frcDesignAppOpen"
PALETTE_ID = "frcDesignAppPalette"
IMPORT_EVENT_ID = "frcDesignAppImport"
PANEL_IDS = ("InsertPanel", "SolidScriptsAddinsPanel")

# Marks a component this made, with the configuration it holds
ATTRIBUTE_GROUP = "FRCDesignApp"
ATTRIBUTE_NAME = "part"

# In cm. The page works from a mesh, which strays this far from the part
ON_FACE = 0.01

FOLDER = os.path.dirname(os.path.abspath(__file__))

# Fusion drops an event handler nothing else holds
handlers = []
import_event = None

# Parts whose file is still arriving, or waiting to be imported, by the page's id
arriving = {}


class Problem(Exception):
    """Something the person can put right; the page has the words."""


# The app


def app_origin():
    override = os.environ.get("FRCDESIGN_APP_ORIGIN")
    if override:
        return override.rstrip("/")
    with open(os.path.join(FOLDER, "origin.txt"), encoding="utf-8") as file:
        return file.read().strip()


def data_folder():
    if sys.platform == "win32":
        base = os.environ["LOCALAPPDATA"]
    else:
        base = os.path.expanduser("~/Library/Application Support")
    return os.path.join(base, NAME)


def install_id():
    """Random, and the only thing that tells one copy of the add-in from another."""
    path = os.path.join(data_folder(), "fusion-install-id")
    try:
        with open(path, encoding="utf-8") as file:
            return str(uuid.UUID(file.read().strip()))
    except (OSError, ValueError):
        pass
    made = str(uuid.uuid4())
    os.makedirs(data_folder(), exist_ok=True)
    with open(path, "w", encoding="utf-8") as file:
        file.write(made)
    return made


def is_app_url(url):
    if url.startswith("about:"):
        return True
    return url.startswith(app_origin() + "/")


def open_externally(url):
    if urlsplit(url).scheme in ("http", "https"):
        webbrowser.open(url)


# Importing


def open_design(app):
    try:
        products = app.activeDocument.products
    except RuntimeError:
        raise Problem("no-document") from None
    design = adsk.fusion.Design.cast(products.itemByProductType("DesignProductType"))
    if not design:
        raise Problem("no-document")
    # Versions of Fusion from before design intents have neither
    intents = getattr(adsk.fusion, "DesignIntentTypes", None)
    if intents and design.designIntent == intents.PartDesignIntentType:
        raise Problem("part-design")
    return design


def target_component(design):
    """The component being edited, unless that's a part this imported."""
    active = design.activeComponent
    if active.attributes.itemByName(ATTRIBUTE_GROUP, ATTRIBUTE_NAME):
        return design.rootComponent
    return active


def made_before(design, file_key):
    for attribute in design.findAttributes(ATTRIBUTE_GROUP, ATTRIBUTE_NAME):
        if attribute.value == file_key and attribute.parent:
            return adsk.fusion.Component.cast(attribute.parent)
    return None


def file_name(name):
    return re.sub(r'[\\/:*?"<>|\x00-\x1f\s]+', " ", name).strip(" .")[:80] or "part"


def import_step(app, target, name, step):
    """The occurrences a STEP file adds to a component."""
    before = target.occurrences.count
    with tempfile.TemporaryDirectory() as folder:
        path = os.path.join(folder, file_name(name) + ".step")
        with open(path, "w", encoding="utf-8", newline="") as file:
            file.write(step)
        manager = app.importManager
        options = manager.createSTEPImportOptions(path)
        options.isViewFit = False
        if not manager.importToTarget(options, target):
            raise RuntimeError("Fusion didn't import the file.")
    occurrences = target.occurrences
    added = [occurrences.item(i) for i in range(before, occurrences.count)]
    if not added:
        raise RuntimeError("Fusion imported nothing.")
    return added


def describe(component, part):
    component.name = part["name"]
    if part.get("partNumber"):
        component.partNumber = part["partNumber"]
    details = [part.get("vendor"), part.get("url")]
    component.description = " ".join(detail for detail in details if detail)


def set_mass(design, component, part):
    """Gives a part its real mass, through a material as dense as it takes."""
    mass = part.get("mass")
    volume = component.physicalProperties.volume  # cm^3
    bodies = list(component.bRepBodies)
    if not mass or not volume or not bodies:
        return
    name = f"{part.get('material') or part['name']} ({mass / volume * 1000:.3f} g/cm^3)"
    before = [(body, body.material, body.appearance) for body in bodies]
    material = design.materials.itemByName(name)
    is_new = not material
    if is_new:
        material = design.materials.addByCopy(bodies[0].material, name)
    for body, _, appearance in before:
        body.material = material
        body.appearance = appearance
    if is_new:
        # Scaled, as Fusion doesn't say what unit the property is in
        properties = material.materialProperties
        density = properties.itemById("structural_Density") or properties.itemByName(
            "Density"
        )
        density.value *= mass / component.physicalProperties.mass
    if abs(component.physicalProperties.mass - mass) > 0.02 * mass:
        for body, old, appearance in before:
            body.material = old
            body.appearance = appearance


def face_at(component, point):
    nearest, distance = None, ON_FACE
    for body in component.bRepBodies:
        for face in body.faces:
            evaluator = face.evaluator
            found, parameter = evaluator.getParameterAtPoint(point)
            if not found or not evaluator.isParameterOnFace(parameter):
                continue
            found, on_face = evaluator.getPointAtParameter(parameter)
            if found and on_face.distanceTo(point) < distance:
                nearest, distance = face, on_face.distanceTo(point)
    if not nearest:
        raise RuntimeError("No face is where it goes.")
    return nearest


def add_decal(component, decal, path):
    with open(path, "wb") as file:
        file.write(base64.b64decode(decal["image"]))
    point = adsk.core.Point3D.create(*decal["point"])
    decals = component.decals
    options = decals.createInput(path, [face_at(component, point)], point)
    options.isChainFaces = False
    transform = adsk.core.Matrix3D.create()
    transform.setWithArray(decal["transform"])
    options.transform = transform
    if not decals.add(options):
        raise RuntimeError("Fusion didn't add it.")


def add_decals(app, component, text):
    """Puts back the decals a STEP file leaves out. Says why any are missing."""
    problem = None
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as folder:
        for index, decal in enumerate(json.loads(text)):
            try:
                add_decal(component, decal, os.path.join(folder, f"{index + 1}.png"))
            except Exception as error:
                app.log(f"{NAME}: couldn't add a decal\n{traceback.format_exc()}")
                problem = problem or str(error)
    return problem


def attempt(app, what, work, *args):
    """For what a part is still worth having without."""
    try:
        work(*args)
    except Exception:
        app.log(f"{NAME}: couldn't {what}\n{traceback.format_exc()}")


def select(app, occurrences):
    selections = app.userInterface.activeSelections
    selections.clear()
    for occurrence in occurrences:
        selections.add(occurrence)


def insert(app, message, step, decals):
    """Says why any of its decals are missing."""
    design = open_design(app)
    target = target_component(design)
    part = message["part"]
    existing = made_before(design, message["fileKey"])
    decal_problem = None
    if existing:
        added = [
            target.occurrences.addExistingComponent(
                existing, adsk.core.Matrix3D.create()
            )
        ]
    else:
        added = import_step(app, target, part["name"], step)
        # A file of several parts stays as Fusion made it, and is imported again next time
        if len(added) == 1:
            component = added[0].component
            attempt(app, "name the part", describe, component, part)
            attempt(app, "set the mass", set_mass, design, component, part)
            component.attributes.add(
                ATTRIBUTE_GROUP, ATTRIBUTE_NAME, message["fileKey"]
            )
            if decals:
                decal_problem = add_decals(app, component, decals)
    attempt(app, "select the part", select, app, added)
    return decal_problem


# The palette


def answer(app, reply):
    palette = app.userInterface.palettes.itemById(PALETTE_ID)
    if palette:
        palette.sendInfoToHTML("answer", json.dumps(reply))


def insert_and_answer(app, message_id):
    message, steps, decals = arriving.pop(message_id)
    try:
        decal_problem = insert(app, message, "".join(steps), "".join(decals))
    except Problem as problem:
        answer(app, {"type": "problem", "id": message_id, "problem": str(problem)})
    except Exception as error:
        app.log(f"{NAME}: couldn't insert a part\n{traceback.format_exc()}")
        answer(
            app,
            {
                "type": "problem",
                "id": message_id,
                "problem": "failed",
                "detail": str(error),
            },
        )
    else:
        reply = {"type": "inserted", "id": message_id}
        if decal_problem:
            reply["decalProblem"] = decal_problem
        answer(app, reply)


def receive(app, data):
    """One of the page's messages. The import waits for an event of its own: Fusion can't import inside this one."""
    message = json.loads(data)
    kind = message.get("type")
    if kind == "insert":
        arriving[message["id"]] = (
            message,
            [None] * message["chunks"],
            [""] * message.get("decalChunks", 0),
        )
    elif kind == "decals":
        _, _, decals = arriving[message["id"]]
        decals[message["index"]] = message["text"]
    elif kind == "step":
        _, steps, _ = arriving[message["id"]]
        steps[message["index"]] = message["text"]
        if None not in steps:
            app.fireCustomEvent(IMPORT_EVENT_ID, message["id"])
    elif kind == "open-url":
        open_externally(message["url"])


def show_palette(app):
    palettes = app.userInterface.palettes
    palette = palettes.itemById(PALETTE_ID)
    if palette:
        palette.isVisible = True
        return
    url = f"{app_origin()}/fusion?install={install_id()}"
    palette = palettes.add(PALETTE_ID, NAME, url, True, True, True, 420, 800, True)
    palette.dockingState = adsk.core.PaletteDockingStates.PaletteDockStateRight
    palette.setMinimumSize(300, 400)
    listen(palette.incomingFromHTML, FromPage(app))
    listen(palette.navigatingURL, Navigating())


def listen(event, handler):
    event.add(handler)
    handlers.append(handler)


class FromPage(adsk.core.HTMLEventHandler):
    def __init__(self, app):
        super().__init__()
        self.app = app

    def notify(self, args):
        try:
            args.returnData = "ok"
            receive(self.app, args.data)
        except Exception:
            self.app.log(f"{NAME}: couldn't read a message\n{traceback.format_exc()}")


class Navigating(adsk.core.NavigationEventHandler):
    def notify(self, args):
        if not is_app_url(args.navigationURL):
            args.launchExternally = True


class Import(adsk.core.CustomEventHandler):
    def __init__(self, app):
        super().__init__()
        self.app = app

    def notify(self, args):
        insert_and_answer(self.app, args.additionalInfo)


class CommandCreated(adsk.core.CommandCreatedEventHandler):
    def __init__(self, app):
        super().__init__()
        self.app = app

    def notify(self, args):
        listen(args.command.execute, CommandExecuted(self.app))


class CommandExecuted(adsk.core.CommandEventHandler):
    def __init__(self, app):
        super().__init__()
        self.app = app

    def notify(self, _args):
        try:
            show_palette(self.app)
        except Exception:
            self.app.userInterface.messageBox(
                f"The {NAME} couldn't open.\n\n{traceback.format_exc()}"
            )


# Starting and stopping


def remove(item):
    if item:
        item.deleteMe()


def clean_up(app):
    ui = app.userInterface
    remove(ui.palettes.itemById(PALETTE_ID))
    for panel_id in PANEL_IDS:
        panel = ui.allToolbarPanels.itemById(panel_id)
        if panel:
            remove(panel.controls.itemById(COMMAND_ID))
    remove(ui.commandDefinitions.itemById(COMMAND_ID))
    try:
        app.unregisterCustomEvent(IMPORT_EVENT_ID)
    except RuntimeError:
        pass  # It wasn't registered
    handlers.clear()
    arriving.clear()


def run(_context):
    global import_event
    app = adsk.core.Application.get()
    ui = app.userInterface
    try:
        # What a crash, or a run stopped halfway, left behind
        clean_up(app)
        import_event = app.registerCustomEvent(IMPORT_EVENT_ID)
        listen(import_event, Import(app))
        command = ui.commandDefinitions.addButtonDefinition(
            COMMAND_ID,
            NAME,
            "Insert parts from FRCDesignLib.",
            os.path.join(FOLDER, "resources"),
        )
        listen(command.commandCreated, CommandCreated(app))
        panels = (ui.allToolbarPanels.itemById(panel_id) for panel_id in PANEL_IDS)
        panel = next(panel for panel in panels if panel)
        control = panel.controls.addCommand(command)
        control.isPromoted = True
        control.isPromotedByDefault = True
    except Exception:
        ui.messageBox(f"The {NAME} couldn't start.\n\n{traceback.format_exc()}")


def stop(_context):
    clean_up(adsk.core.Application.get())
