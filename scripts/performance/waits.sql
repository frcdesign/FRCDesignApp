-- How long people wait: launch to a usable library, and the main actions that worked.
SELECT
    blob7 AS wait,
    SUM(double2) AS times,
    quantileExactWeighted(0.5)(double1, sampleInterval * double2) AS p50_ms,
    quantileExactWeighted(0.95)(double1, sampleInterval * double2) AS p95_ms
FROM events.analyticsEngine.frc_design_app_performance
WHERE timestamp > NOW() - INTERVAL '7' DAY
    AND blob1 = 'client'
    AND blob2 = 'production'
    AND blob8 != 'failed'
GROUP BY wait
ORDER BY times DESC
