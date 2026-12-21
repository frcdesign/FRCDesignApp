-- drizzle-kit leaves ON DELETE out of an added column, so a deprecated FeatureScript's links would block its delete.
ALTER TABLE `insertables` ADD `suggested_featurescript_id` text REFERENCES featurescripts(id) ON DELETE SET NULL;--> statement-breakpoint
-- The parts each released FeatureScript makes, by document and tab; none where the feature has no row.
-- robotFrame: S - Square Beam (GB), S - U Beam  (GB), S - L Beam (GB), S - Flat Beam (GB), S - Gotube (GB), Aluminum Box Tube (WCP), Aluminum Box Tube - VersaFrame (VEX), Aluminum Box Tube (AM), Aluminum Box Tube (TTB), Aluminum Box Tube - MAXTube (REV), CF Box Tube (WCP), Aluminum Box Tube (LAI), Aluminum Box Tube (SWYFT), Aluminum Angle (WCP), Aluminum Angle (REV), Aluminum C-Channel (WCP), Aluminum Extrusion - 1" (REV)
UPDATE `insertables` SET `suggested_featurescript_id` = (SELECT `id` FROM `featurescripts` WHERE `feature_type` = 'robotFrame')
WHERE (`document_id`, `element_id`) IN (VALUES
    ('c35c5483f4a0608a90dbbef3', 'c8bef58919b7ff6411fe8e3a'),
    ('c35c5483f4a0608a90dbbef3', '66a8df602c566de061562647'),
    ('c35c5483f4a0608a90dbbef3', '004830f6ca7091f86031df95'),
    ('c35c5483f4a0608a90dbbef3', '9148ed443386fa4bc23f5ea2'),
    ('d27f6611d9012810fbaf7f9a', '91d2df9148c40283cdb82957'),
    ('360f7941a43b138116bd29b6', 'ebea1875d8de5eb9017f3381'),
    ('360f7941a43b138116bd29b6', 'f79de3fe644a5b9ce437efbe'),
    ('360f7941a43b138116bd29b6', '549b020597d690a54d20ab1b'),
    ('360f7941a43b138116bd29b6', 'dc2d247793ac129b73b86256'),
    ('360f7941a43b138116bd29b6', 'b3403ce7d4e61feb2e8fca6e'),
    ('360f7941a43b138116bd29b6', '44626756a2117f0875946b9c'),
    ('360f7941a43b138116bd29b6', 'fdfbbd562eb475cf3a3ac14e'),
    ('360f7941a43b138116bd29b6', '0600cf026df5865989267bd6'),
    ('360f7941a43b138116bd29b6', '35143e068418c842307c1fb4'),
    ('360f7941a43b138116bd29b6', 'dc6910c2976d85940b6f68c7'),
    ('360f7941a43b138116bd29b6', '0eb23b3e63b88796e6579cda'),
    ('360f7941a43b138116bd29b6', '3e3255943c66d7d18e7db4d6'));--> statement-breakpoint
-- robotSpacer: Custom Spacer, Custom Round ID Spacer, Custom Snap-On Hex Shaft Spacer
UPDATE `insertables` SET `suggested_featurescript_id` = (SELECT `id` FROM `featurescripts` WHERE `feature_type` = 'robotSpacer')
WHERE (`document_id`, `element_id`) IN (VALUES
    ('c4dcc85e670893bc8e75e785', '026c5b9ce07c8175d44cd6f1'),
    ('c4dcc85e670893bc8e75e785', '63e04ec3d41109c45fe72517'),
    ('c4dcc85e670893bc8e75e785', '0f28aa1406ce60249a1b89d1'));--> statement-breakpoint
-- robotShaft: Custom Shaft, Hex Shaft (SWYFT), Hex Shaft (WCP), Hex Shaft (VEX), Hex Shaft (TTB), Hex Shaft (REV), Hex Shaft (AM), Spline - 15t SplineXS (SWYFT), Spline - SplineXL (WCP), Spline - MAXSpline (REV), Spline - 15t SplineXS (TTB), Spline - 15t SplineXS (REV), Spline - 15t SplineXS (WCP)
UPDATE `insertables` SET `suggested_featurescript_id` = (SELECT `id` FROM `featurescripts` WHERE `feature_type` = 'robotShaft')
WHERE (`document_id`, `element_id`) IN (VALUES
    ('51595963ff8376d871dc5832', 'bd3c1ed477908e6ed32dd30e'),
    ('360f7941a43b138116bd29b6', '42907714dd183f31775e71a3'),
    ('360f7941a43b138116bd29b6', '9f4aace5c3f38ced43b69179'),
    ('360f7941a43b138116bd29b6', '37cb7458824b096f26de09ac'),
    ('360f7941a43b138116bd29b6', '7ef6dc6725354cb2ae41057d'),
    ('360f7941a43b138116bd29b6', 'b8dcb64c5a473f3ef0f1447c'),
    ('360f7941a43b138116bd29b6', '3df8d629f75699b88f9e00a4'),
    ('360f7941a43b138116bd29b6', 'b5156e833801a49b436ff038'),
    ('360f7941a43b138116bd29b6', 'd64d6336a82383f0fd911f02'),
    ('360f7941a43b138116bd29b6', '482b8f4a4fd8d685dce3c32b'),
    ('360f7941a43b138116bd29b6', 'f149e24f5597fa0716b1c4c6'),
    ('360f7941a43b138116bd29b6', 'cf151f3a70aec34bd69ade8b'),
    ('360f7941a43b138116bd29b6', '45dcfe18b79531d5e7ff4f4a'));--> statement-breakpoint
-- robotNutStrip: Nut Strip (REV), Nut Strip (WCP), Nut Strip (LAI)
UPDATE `insertables` SET `suggested_featurescript_id` = (SELECT `id` FROM `featurescripts` WHERE `feature_type` = 'robotNutStrip')
WHERE (`document_id`, `element_id`) IN (VALUES
    ('b0e317da377b0565c96fc265', '617faa3414035fc49e25bc9f'),
    ('b0e317da377b0565c96fc265', '35fac3305fac3ec6dbac9dca'),
    ('b0e317da377b0565c96fc265', 'ec1ee75c39fcb52457ac2896'));--> statement-breakpoint
-- robotBearingHat: Bearing Retention Hat (WCP), Bearing Retention Hat (TTB), Bearing Retention Hat (LAI), Bearing Retention Plate (REV)
UPDATE `insertables` SET `suggested_featurescript_id` = (SELECT `id` FROM `featurescripts` WHERE `feature_type` = 'robotBearingHat')
WHERE (`document_id`, `element_id`) IN (VALUES
    ('871d0cad06b1c23db69c5d1e', 'c5041a53e6746dbc5de1296e'),
    ('871d0cad06b1c23db69c5d1e', '56fcb19121320cabc079e003'),
    ('871d0cad06b1c23db69c5d1e', '652a23bcb5d0631efb082e93'),
    ('871d0cad06b1c23db69c5d1e', '80a27e534bcf454aa9b15f79'));--> statement-breakpoint
-- robotPulley: Custom Pulley, GT2 2mm Pulley - Custom Configurable, Custom Configurable Pulley
UPDATE `insertables` SET `suggested_featurescript_id` = (SELECT `id` FROM `featurescripts` WHERE `feature_type` = 'robotPulley')
WHERE (`document_id`, `element_id`) IN (VALUES
    ('10f95c1c843890d2c6bc8e1c', 'f36fbcd059de95d42ac72613'),
    ('7348c911d6b36d3b222c1dfe', 'd5bacee4ba70d31047c4e250'),
    ('7348c911d6b36d3b222c1dfe', '5a1597359079e8bf4a5dbefb'));
