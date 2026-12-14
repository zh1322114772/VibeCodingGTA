# Downtown driving benchmark

Build with `npm run build` and launch with `npm run preview`. Use a fresh browser profile on localhost, default keyboard bindings, a 1920 × 1080 viewport, High quality and shadows. Enter the city and wait for the urban layout to load. Keep the tab visible.

Run `node scripts/print-city-drive.mjs` in the repository. Review the printed script and run it in the local game page's developer console. Undock developer tools to preserve the viewport. The script sets sunny noon, places the car once and sends steering, throttle and braking inputs for a 15-second warmup and a 300-second recording. Leave the controls alone until `window.cityDrive.running` becomes false. Reload the isolated page afterwards to return to normal play.

Inspect `window.cityDrive.reason` and `window.cityDrive.frames`. Only a complete run with full frame coverage is suitable for comparison. Save the raw result with `copy(JSON.stringify(window.cityDrive))` in Chromium DevTools. The per-second samples contain local coordinates, speed, condition, route offset, renderer counts, chunk and queue counts and available heap readings. Distance counts movement after warmup. Queue counts are snapshots and cannot identify every stall.

The reference route uses the 2.02 km City Hall Crescent right lane with live traffic. The controller aims 10 m ahead (15 m near the roundabout) and requests about 14 m/s on straights. It checks for moving traffic up to 8 m ahead every 125 ms and slows to 2 m/s when following another car. It ends early on pause, tab hiding, loss of vehicle control, a stop longer than six seconds or a deviation greater than 12 m. Failure is recorded without teleporting past the problem. Reload before repeating. The controller test uses simulated vehicle dynamics and cannot measure rendering performance.

Compare the reciprocal of the median frame interval, p95 and p99 with the hardware targets in [the gameplay specification](../docs/spec/03-gameplay-and-systems.md). Record the GPU, browser and viewport. A software renderer or unverified hardware cannot certify the RTX 3080 target. This short loop does not replace the 15-minute soak.


The streaming latency field added after the Cycle 347 drive reports cumulative successful job counts and enqueue-to-commit times in milliseconds, including asynchronous preparation. For a measurement window, subtract the first total from the last total and divide by the change in count. The maximum and slowest key cover the queue lifetime. Cancelled jobs and failed commits are excluded.

The [Cycle 347 recording summary](CITY_DRIVE_347.json) covers build 5f07f5d. Its browser reported an NVIDIA GeForce RTX 3080 via ANGLE. The software-renderer detector labels every unrecognized renderer as unknown. The benchmark uses the unmasked device description for identification.

## Mixed endurance test

Use a fresh local session as above and run `node scripts/print-mixed-soak.mjs` to print the browser command. The test runs three rounds of 150 s flight and 150 s driving each. Each return goes through the same distant staging point and waits for Downtown queues to settle. Flights use the recovery control to return to the runway. A stopped drive retries with the remaining duration at another station. The ninth reset aborts the test. Record reset counts with the results.

Read `window.mixedSoak` after its phase becomes complete or failed. Browser heap samples include uncollected garbage. To measure retained JS heap in a Chromium test context, expose this optional measurement callback on the isolated page before running the command.

```js
const session = await page.context().newCDPSession(page);
await page.exposeFunction('measureRetainedHeap', async () => {
  await session.send('HeapProfiler.collectGarbage');
  return (await session.send('Runtime.getHeapUsage')).usedSize;
});
```

Compare the first and last entries in `returns` after checking that the locations and active chunk counts match. Compare textures and geometries separately. Inspect page errors, failed requests and HTTP errors throughout the run. The [Cycle 348 measurements](MIXED_SOAK_348.json) include failures captured by the browser harness.
