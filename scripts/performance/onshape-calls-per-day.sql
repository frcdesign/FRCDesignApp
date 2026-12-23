-- Onshape requests each feature made, per day.
SELECT
    toStartOfDay(timestamp) AS day,
    blob3 AS feature,
    SUM(double2) AS calls
FROM events.analyticsEngine.frc_design_app_performance
WHERE timestamp > NOW() - INTERVAL '30' DAY
    AND blob1 = 'onshape'
    AND blob2 = 'production'
GROUP BY day, feature
ORDER BY day, calls DESC
