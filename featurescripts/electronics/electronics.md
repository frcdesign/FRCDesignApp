# Electronics

## Summary

The electronics FRC robots carry most, generated for FRCDesignApp: `libraryElectronicDevice`, with a Part Studio for each
device. Each device is one part: its housing with its mounting holes, its connectors, levers and lights where they stand,
each in its own color, and its lettering and logos printed on it as decals.

Files:

- `electronics.fs`: the feature.
- `ports.fs`: Ethernet, USB, push-in terminals and pin headers, for any device that has them.
- `limelightElectronics.fs`, `niElectronics.fs`, `ctreElectronics.fs`, `revElectronics.fs`, `powerElectronics.fs`, `signalElectronics.fs`, `connectorElectronics.fs`, `sensorElectronics.fs`, `networkElectronics.fs`,
  `thriftyElectronics.fs`: a function for each device, building it from its dimensions with `elevatorBlocks/blockShapes.fs`.
- `electronicTables.ts`: the devices and their properties. It generates `electronicTables.gen.fs` and FRCDesign's
  manifest (`electronics.gen.json`), and each decal's PNG.
- `lib/`: the outlines the decals are drawn from.
- `sensorTables.ts`: the sensors' set and manifest (`sensors.gen.json`), from the same tables.
- `vendor/`: the STEP files, drawings and data sheets the dimensions are from. Two of REV's STEP files are too big to
  keep: [REV-11-1850](https://www.revrobotics.com/content/cad/REV-11-1850.STEP) (70 MB) and
  [REV-11-1956](https://www.revrobotics.com/content/cad/REV-11-1956.STEP) (14 MB), as is
  [REV-11-1271](https://www.revrobotics.com/content/cad/REV-11-1271.STEP) (10 MB).
  The sensors' drawings are linked in [Sensors](#sensors) instead.

Unreleased. It's two part sets (see docs/featurescripts/parts.md): `[parts.electronics]`, for FRCDesignLib's Control
System, and `[parts.sensors]`, for its Sensors & Cameras.

## Strings

Its labels and descriptions are in [electronics.strings.txt](electronics.strings.txt), which `fs gen` writes. It has no
messages of its own.

| Tab | Part's name | Vendor | Part number | Weight | From |
| --- | --- | --- | --- | --- | --- |
| roboRIO 2.0 | roboRIO 2.0 | AndyMark | am-3000a | 330 g, the first roboRIO's | NI's STEP file |
| SystemCore | SystemCore | AndyMark | am-6000 | 215 g | Limelight's STEP file |
| Power Distribution Hub | Power Distribution Hub (PDH) | REV | REV-11-1850 | 517 g | REV's STEP file |
| Power Distribution Panel 2.0 | Power Distribution Panel 2.0 (PDP) | CTRE | 24-806880 | 1.2 lb | FRCDesignLib's CAD |
| AndyMark Power Distribution | AndyMark Power Distribution (AMPD) | AndyMark | am-5754 | 1.25 lb | FRCDesignLib's CAD |
| Robot Battery | Robot Battery | MK Battery | ES17-12 | 5.86 kg | MK's data sheet |
| SB50 Battery Connector | SB50 Battery Connector | Anderson Power | 992G1, its red housing | 28 g, assumed, with its contacts | [Anderson's data sheet](https://www.andersonpower.com/product/sb50-standard-housings-red-bk/) |
| 120A Main Breaker | 120A Main Breaker | AndyMark | am-0282a | 109 g | Bussmann's Series 185 sheet, and AndyMark's STEP file of the 185 |
| CANnect Direct, CANnect Inject | CANnect V2 Direct, CANnect V2 Inject | SWYFT Robotics | SR-CAN-DIRECT-02, SR-CAN-INJECT-02 | 32 g, 16 g, assumed | Its STEP files, and [its page's](https://swyftrobotics.com/kits/swyft-cannect-v2) photographs |
| Terminal Block | 2x12 Position Terminal Block (16A) | CZH-LABS | B091F9CGQF, Amazon's | 38 g, assumed | The CAD of it in Citrus Circuits' 2022 robot, and [its listing](https://www.amazon.com/dp/B091F9CGQF) |
| Robot Radio | Robot Radio (VH-109) | WCP | WCP-1538 | 181 g | Vivid-Hosting's drawing |
| CANivore | CANivore CAN FD Adapter | WCP | WCP-1522 | 45 g, estimated | CTRE's STEP file |
| Robot Signal Light | Robot Signal Light (RSL) | AndyMark | am-3583 | 49 g | Werma's data sheet and STEP file |
| SPARK MAX | SPARK MAX Brushless Motor Controller | REV | REV-11-2158 | 113 g | REV's STEP file |
| Mini Power Module | Mini Power Module (MPM) | REV | REV-11-1956 | 57 g, estimated | REV's STEP file |
| Voltage Regulator Module | Voltage Regulator Module (VRM) | CTRE | 14-868277, discontinued | 51 g | [CTRE's guide](https://ctre.download/files/user-manual/VRM%20User%27s%20Guide.pdf) and pictures |
| CANdle | CANdle LED Driver | CTRE | 20-676876 | 30 g, assumed | FRCDesignLib's CAD |
| NEO Vortex Solo Adapter | NEO Vortex Solo Adapter | REV | REV-11-2828 | 95 g, with its wires | FRCDesignLib's CAD |
| Pneumatic Hub | Pneumatic Hub (PH) | REV | REV-11-1852 | 74 g | FRCDesignLib's CAD |
| Orange Pi 5 | Orange Pi 5 | Orange Pi | none | 46 g | FRCDesignLib's CAD |
| Orange Pi 5 Case | Orange Pi 5 in Redux's Case | Redux Robotics | none | 120 g, assumed, with its board | FRCDesignLib's CAD |
| Zinc-V | Zinc-V Step-Down Regulator | Redux Robotics | none | 12 g, assumed | FRCDesignLib's CAD |
| MitoCANdria | MitoCANdria | The Thrifty Bot | TTB-0237 | 120 g, assumed | FRCDesignLib's CAD |
| Network Switch (Brainboxes) | Brainboxes SW-005 Network Switch | Brainboxes | SW-005 | 134 g | FRCDesignLib's CAD |
| Network Switch (TP-Link) | TP-Link TL-SF1005D Network Switch | TP-Link | TL-SF1005D | 80 g, assumed | FRCDesignLib's CAD |
| Limelight 4 | Limelight 4 Camera | AndyMark | am-3833_4 | 200 g, assumed | Limelight's STEP file and drawing |
| Limelight 3 | Limelight 3 Camera | Limelight | None listed | 120 g, assumed | Limelight's STEP file and drawing |
| Limelight 3G | Limelight 3G Camera | Limelight | None listed | 170 g, assumed | Limelight's STEP file and drawing |
| Powerpole Pair | Powerpole 45A Pair | WCP | WCP-2529 | 6 g, assumed | FRCDesignLib's Kraken X60 powerpole board (WCP-1380) |
| Molex SL 2-Pin | Molex SL 2-Pin Locking Housing | AndyMark | am-5222 | 1 g, assumed | The same board |
| 4 AWG 90 Degree Lug, #10 Stud | 4 AWG 90 Degree Lug, #10 Stud | Ferrules Direct | LBF410 | 12 g | [Ferrules Direct's product page](https://www.ferrulesdirect.com/products/lbf410) |
| 4 AWG 90 Degree Lug, 1/4 in. Stud | 4 AWG 90 Degree Lug, 1/4 in. Stud | Ferrules Direct | LBF414 | 12 g | [Ferrules Direct's product page](https://www.ferrulesdirect.com/products/lbf414-90-degree-long-barrel-compression-lug-4awg-1-4-stud) |
| CANrange | CANrange Distance Sensor | WCP | WCP-1699 | 17 g, without its enclosure | [CTRE's guide](https://ctre.download/files/user-manual/CANrange%20User's%20Guide.pdf) |
| LaserCAN | LaserCAN Distance Sensor | Grapple Robotics | lasercan | 1.9 g, estimated | [Grapple's drawing](https://github.com/GrappleRobotics/LaserCAN/blob/master/LaserCAN-Major-Dimensions.pdf) |
| CAN Lidar Sensor | CAN Lidar Distance Sensor | AndyMark | am-5684 | 9.7 g, estimated | [AndyMark's specifications](https://docs.andymark.com/frc-electronics/can-sensors/can-lidar-am-5684/specifications) |
| Time-of-Flight Sensor | Time-of-Flight Distance Sensor (SEN-36005) | Playing With Fusion | SEN-36005 | 8.6 g, estimated | [Its drawing](https://www.playingwithfusion.com/files/sen36005_drawing.pdf) |
| 2m Distance Sensor | 2m Distance Sensor | REV | REV-31-1505 | 6.8 g, estimated | [REV's product page](https://www.revrobotics.com/rev-31-1505/) |
| Color Sensor V3 | Color Sensor V3 | REV | REV-31-1557 | 7 g, estimated | [REV's specifications](https://docs.revrobotics.com/rev-crossover-products/sensors/color-sensor/specs) |
| Retroreflective Sensor | Banner Retroreflective Sensor (DQ12AB6LV) | WCP | WCP-2565 | 2.6 g, estimated, without its cable | [Banner's 213155](https://info.bannerengineering.com/cs/groups/public/documents/literature/213155.pdf) |
| Diffuse Sensor | Banner Diffuse Sensor (Q20ND) | WCP | WCP-2566 | 8.9 g, estimated, without its cable | [Banner's 127816](https://info.bannerengineering.com/cs/groups/public/documents/literature/127816.pdf) |
| 5mm Break Beam Emitter, 5mm Break Beam Receiver | 5mm IR Break Beam Emitter, 5mm IR Break Beam Receiver | Adafruit | 2168 | 3 g each | [Adafruit's product page](https://www.adafruit.com/product/2168) |
| 3mm Break Beam Emitter, 3mm Break Beam Receiver | 3mm IR Break Beam Emitter, 3mm IR Break Beam Receiver | Adafruit | 2167 | 3 g each, assumed | [Adafruit's diagram](https://cdn-shop.adafruit.com/product-files/2167/2167diagram.jpg) |
| Through Bore Encoder | Through Bore Encoder | REV | REV-11-1271 | 23 g | [REV's drawing](https://www.revrobotics.com/content/docs/REV-11-1271-DR.pdf) and STEP file |
| WCP ThroughBore | WCP ThroughBore Powered by CANcoder (1/2" Hex) | WCP | WCP-1655 | 26.5 g, assumed | WCP's drawing and STEP file, from [its page](https://wcproducts.com/products/wcp-1655) |
| Pigeon 2.0 | Pigeon 2.0 IMU | WCP | WCP-1521 | 30 g | [CTRE's guide](https://ctre.download/files/user-manual/Pigeon2%20User's%20Guide.pdf) |
| Talon FXS | Talon FXS Motor Controller | WCP | WCP-1692 | 136 g, with its mounting plate | CTRE's guide, and WCP's STEP file |
| SPARK Flex | SPARK Flex Brushless Motor Controller | REV | REV-11-2159 | 142 g, with its wires | REV's drawing and CAD of it on a NEO Vortex, from [its page](https://www.revrobotics.com/rev-11-2159/) |
| Thrifty Nova | Thrifty Nova Brushless Motor Controller | The Thrifty Bot | TTB-0100 | 0.225 lb | FRCDesignLib's CAD, and The Thrifty Bot's drawing and pictures |
| Servo Hub | Servo Hub | REV | REV-11-1855 | 44 g | REV's STEP file, from [its page](https://www.revrobotics.com/rev-11-1855/) |
| CANdi | CANdi CAN Digital Input Device | WCP | WCP-1698 | 28.1 g, without its wires | FRCDesignLib's CAD, and [CTRE's guide](https://ctre.download/files/user-manual/CANdi%20User%27s%20Guide.pdf) |
| CANcoder | CANcoder Magnetic Encoder | WCP | WCP-1484 | 32 g, with its wires and magnet | WCP's STEP file, from [its page](https://wcproducts.com/products/wcp-1484) |
| Magnetic Limit Switch, Limit Switch Magnet | Magnetic Limit Switch, Magnetic Limit Switch Magnet | REV | REV-31-1462 | 7 g and 1.4 g, assumed | REV's drawing and STEP file, from [its page](https://www.revrobotics.com/rev-31-1462/) |
| Encoder Magnet 1/4 x 1/2 in, Encoder Magnet 6 x 2.5 mm, Encoder Ring Magnet | The same, with their sizes | WCP | WCP-0156, WCP-0035, WCP-0030 | 3 g, 0.53 g and 4.5 g, from their volumes | Their names in WCP's store |
| USB Camera (38 mm) | OV9281 USB Camera (38 mm Square) | Arducam | B0332 | 20 g, assumed | FRCDesignLib's CAD |
| ThriftyCam | ThriftyCam (80 Degree Lens) | The Thrifty Bot | TTB-0241 | 0.128 lb | FRCDesignLib's CAD |

Names are FRCDesignLib's, but for the sensors', and each Description is its product page. The mass is always an override: a
simplified device's volume doesn't give its weight.

## How it works

A Part Studio's one input, the device, is fixed, so it has no configuration and FRCDesign lists each device by its own
name.

A device sits with its mounting face on the XY plane, centered on the origin and up along +Z, with a mate connector
there. The signal light's is its panel's top face, with its stem through the panel and its washer and nut below.

Each power terminal has a mate connector named for what goes there, such as `batteryPositive`, pointing the way its wire
leaves. The battery's and the main breaker's are where a lug sits, pointing out along its bolt, and a lug's is where its
wire goes in. The manifest names them, says what each device does in a robot, and gives the room its wires need to bend, for
FRCDesign's assembly checks.

1. The device's builder makes its pieces, one for each color, with `buildPiece` in millimeters.
2. The pieces are united into one part. Each runs into the next rather than only touching it, so the union leaves one
   solid. Two pieces' sides are never flush, as the union would merge them into one face of one color.
3. Its `decals` are printed: each an image drawn from outlines, on the flat or round face at a point. The CTRE, REV and roboRIO
   ones are traced from their makers' CAD where it has them, and the rest are drawn from the makers' pictures, their
   lettering in Inter, or in Liberation Sans on the Voltage Regulator Module. The logos are their makers'.
4. A sensor's mounting holes are cut last, from the table's `holes`, and marked with their size as the Hole feature marks
   them.

A port's pocket is cut smaller than the port, whose walls then run into the pocket's: faces that only touch are slow to unite.

What repeats, as levers and fuse slots do, is one sketch and one extrude, to regenerate quickly.

## Sensors

A sensor's mate connector `beam` stands on its window and points the way it looks. The manifest's `beam` says the same in
the device's own millimeters, with its range, its field of view where that's published, and what has to face it:

| Sensor | Mounting holes | Looks | Range | Field of view | Faces |
| --- | --- | --- | --- | --- | --- |
| CANrange | Two for #4, 25.4 mm apart | Up | 3 m | 27° | |
| LaserCAN | Two for M3, 18 by 18 mm apart | Up | 4 m | 27° | |
| CAN Lidar Sensor | Two for #10, 38.1 mm apart | Up | 4 m | 25° | |
| Time-of-Flight Sensor | Two 3.3 mm, 49.19 mm apart | Up | 4 m | 27° | |
| 2m Distance Sensor | Two for M3, 32 mm apart | Up | 2 m | 25° | |
| Color Sensor V3 | Two for M3, 32 mm apart | Up | 100 mm | Not published | |
| Retroreflective Sensor | Two for M3, 15 mm apart | Along +X | 3 m | Not published | A reflector |
| Diffuse Sensor | Two tapped M3, 25.4 mm apart | Along +X | 250 mm | Not published | |
| Break beams | One 2.4 mm | Up | 500 mm (5 mm), 250 mm (3 mm) | 10° | Its other half |

The range is the farthest it's sold as sensing, and the field of view the whole angle at its widest setting. Banner's two lie
on their sides, as their holes go across their beams.

A break beam's emitter and receiver are a studio each, as each is placed by itself. Adafruit sells the two as one part
number, so a robot's parts list counts it twice for a pair.

## Issues found

- **Sensors to measure:**
  - CANrange: its weight. CTRE's leaves out its enclosure.
  - Limelight 3, 3G and 4, and CANivore: their weights, and what the Limelight 3's housing is made of.
  - Voltage Regulator Module: its mounting holes, 47.75 by 42.93 mm apart and 3.81 mm across, are from FRCDesignLib's sketch of it, and
    its ears' height is scaled off CTRE's pictures. CTRE's guide gives only its overall size.
  - USB Camera (38 mm): FRCDesignLib's names no maker. It's taken as Arducam's B0332, whose 70° lens fits the view drawn in
    that CAD, and its markings are left out until there's a photo to draw them from.
  - LaserCAN: it's the bare board, as Grapple sells it. The case The Thrifty Bot adds (TTB-0112) has no published
    dimensions. Its thickness, 1.6 mm, and its parts' heights are assumed; Grapple's page gives 7.5 mm in all.
  - CAN Lidar Sensor: its windows are scaled off the IMU's drawing, which AndyMark's lidar page shows. That drawing's
    housing is 0.48 in tall, where the lidar's page says 0.51 in.
  - Time-of-Flight Sensor and Color Sensor V3: their holes' diameters are scaled off their drawings.
  - 2m Distance Sensor: only its size, and its holes' size and spacing, are published. Its windows are from its picture, and the
    rest is the Color Sensor V3's.
  - Break beams: how far their lights stand out is assumed.
- **Sensors left out:** the Canandcolor and Canandgyro, as Redux Robotics is closing, with no new hardware, and gives no part number
  for them.
- **Colors assumed**, as the CAD gives none: the Pneumatic Hub's CAN and power terminals and orange levers, and the Zinc-V's
  board and both network switches' cases.
- The MitoCANdria's case is assumed aluminum. Its lettering, the switches' and the ThriftyCam's are left out, as the CAD has none.
- Left out: REV's Radio Power Module, which it has discontinued.
- Assumed: the order of the CANcoder's wires, and where the Talon FXS's motor sensor port is, which is from CTRE's picture.
- REV sells the magnetic limit switch and its magnet as one part number, so a robot's parts list counts it twice for a pair.
- No sensor has room for its wires in the manifest, since no maker says how far they need to bend.

- Not yet tried in Onshape: none of it has regenerated there.
- The main breaker's trip button tops out at 1.63 in, scaled off the sheet's drawing, where AndyMark gives 1.5 in.
- **The Mini Power Module's weight is estimated.** REV's page says 18 g, under half what its parts could weigh.
- The SystemCore's weight is from its alpha specification; its shape is the production one's. AndyMark sells it as
  am-6000_2GB and am-6000_4GB, alike but for their memory, so its part number is what they share.
- Housings' materials are assumed to be ABS, but for the battery's and the signal light's.
- The battery's terminals and the recesses they stand in are scaled off MK's drawing, which gives only its size.
- **The lugs need measuring.** Their drawing isn't to scale and leaves out how far the barrel is from the hole: 14 mm is
  scaled off the shop's photo. The tongue's 2 mm and the bend's 6 mm are assumed. Their weight is the shop's shipping weight.
- **The LBF410 doesn't fit the main breaker.** Its hole is 5.6 mm, and Bussmann's sheet gives 1/4"-28 studs, 6.35 mm across.
  The LBF414 is the same lug for a 1/4 in. stud.
- The straight lugs' holes are taken to be as far from the tongue's end as the 90 degree ones', which their pages leave out.
- The main breaker's nuts are drawn a lug's thickness, 2 mm, up its studs, so a lug fits under them.
- The Powerpole pair's and the Molex SL's weights are assumed. The Molex SL is a plain block. The Powerpole pair has one
  part number, its red housing's; the black one is WCP-2530.
- The SB50 Battery Connector has 6 AWG contacts, the largest it takes and the smallest FRC allows from the battery. Its nose's
  walls and its contacts' places are scaled off its data sheet's drawing, and its molded lettering and springs are left out. The
  same part is both halves: turn one over about X at the other's `plug` to plug them in.
- Only MK's battery is here. FRCDesignLib offers five others, which 14% of its inserts choose.
- The radio is the first VH-109. V2 (WCP-2212) has another housing, whose dimensions aren't published.
- **Terminals nobody has labeled:** which of the main breaker's studs is the battery's. The SystemCore's and the radio's are
  as the pictures of them show.
- The radio's two Ethernet ports on its other end have no labels here, as no picture found shows them.
- **CANnect's weight is assumed**, from its pieces' volumes: SWYFT lists 91 g and 45 g, which may be with its cable. Its housing
  is resin, taken as ABS. The Direct's labels are drawn from photographs taken at an angle, so they may be a little out of place.
- **The Terminal Block's labels, colors and terminals' insides are assumed.** Its size, holes and pins are from Citrus's CAD, which
  is only boxes, and its listing gives its terminals' kind and spacing. That its outputs alternate A and B is a guess.
- The room wires need is assumed: 2 in. for the battery's 6 AWG, and 1.5 in. for the rest.
- The Power Distribution Panel 2.0 has a breaker in each slot, as FRCDesignLib's has, which hide its slots. They're the taller kind.
- The AndyMark Power Distribution has a breaker in each slot too. Its lettering is left out, as its CAD has none and no picture was found. Its material and colors are assumed.
- The CANdle's wires to its lights share one mate connector, as which carries what wasn't found.
- The Orange Pi 5 case is the one with its Zinc-V outside and no vents. It's printed, so it can still be made though Redux is closing.
- The CANdi is 0.72 in tall, as its guide's drawing and the CAD have it. The guide's table says 0.83 in.
- The Thrifty Nova's wires are cut short: they come 150 mm long. Its lettering is drawn from pictures, so it may be a little out
  of place, and its two #6 screws' holes are drawn but not marked as holes.
- The SPARK Flex is the one that stands by itself. A NEO Vortex with one docked on it isn't a device here. Its label is drawn a
  little small, to stay on the flat it's on.
- The Servo Hub's two RS-485 ports and its servo ports have no mate connectors.
- Left out: breakers and fuses in the other devices' slots, wires past their first few millimeters, and most of the battery's small print.
  The SPARK MAX's data port is open, without its plug.
