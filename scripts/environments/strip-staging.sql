-- Run on a new Preview's copy of staging's D1, before it deploys. Staging's webhooks are registered to staging, with its
-- tokens, and each Preview session is granted its FeatureScript document by staging, so neither is a Preview's.
DELETE FROM onshape_webhooks;
DELETE FROM preview_settings;
