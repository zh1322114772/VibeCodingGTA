// Prints the browser command so the same drive works on preview builds and
// developer machines without a browser automation dependency.
import { cityDriveRoute, startCityDrive } from './city-drive.mjs';

console.log('(' + startCityDrive.toString() + ')(' + JSON.stringify(await cityDriveRoute()) + ');');
