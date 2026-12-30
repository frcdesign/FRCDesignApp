-- Run on a new Preview's copy of staging's D1, before it deploys. Staging's webhooks are registered to staging, with its
-- tokens, and each Preview session is granted its FeatureScript document by staging, so neither is a Preview's.
-- Nobody signs in to a Preview by email, so it gets no one's address, and staging's invite links stay staging's.
DELETE FROM onshape_webhooks;
DELETE FROM preview_settings;
DELETE FROM sign_in_codes;
DELETE FROM accounts;
DELETE FROM team_invites;
