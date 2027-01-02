-- How long Onshape takes to answer, by feature and endpoint.
SELECT
    blob3 AS feature,
    blob6 AS method,
    blob7 AS endpoint,
    SUM(double2) AS times,
    quantileExactWeighted(0.5)(double1, sampleInterval * double2) AS p50_ms,
    quantileExactWeighted(0.95)(double1, sampleInterval * double2) AS p95_ms
FROM events.analyticsEngine.frc_design_app_performance
WHERE timestamp > NOW() - INTERVAL '7' DAY
    AND blob1 = 'onshape'
    AND blob2 = 'production'
    AND blob4 != 'ci'
GROUP BY feature, method, endpoint
ORDER BY times DESC
