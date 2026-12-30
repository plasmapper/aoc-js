import { delay, Console, PixelMap, Vector2D } from "../../utility.mjs";

const asteroidColorIndex = 1;
const asteroidColor = "#999999";
const bestMonitoringLocationColorIndex = 2;
const bestMonitoringLocationColor = "#ffff00";
const detectedAsteroidColorIndex = 3;
const detectedAsteroidColor = "#ffffff";

export default class  {
  /**
   * @param {Console} solConsole Solution console.
   * @param {HTMLElement} visContainer Visualization container.
   */
  constructor(solConsole, visContainer) {
    this.isSolving = false;
    this.isStopping = false;
    this.solConsole = typeof solConsole !== "undefined" ? solConsole : new Console();
    this.visContainer = visContainer;
  }
  
  /**
    * Parses the puzzle input.
    * @param {string} input Puzzle input.
    * @returns {number[][]} Map.
    */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let map = input.trim().split(/\r?\n/).map((line, index, lines) => {
      if (line.length != lines[0].length)
        throw new Error(`Invalid length of line ${index + 1}`);
      if (!/^[\.#]+$/.test(line))
        throw new Error(`Invalid data in line ${index + 1}`);
      return line.split("").map(e => e == "." ? 0 : asteroidColorIndex);
    });

    consoleLine.innerHTML += " done.";
    return map;
  }

  /**
   * Finds the number of asteroids detected from the best monitoring location (part 1) or 100 * X + Y for the 200th vaporized asteroid (part 2).
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number} Number of asteroids detected from the best monitoring location (part 1) or 100 * X + Y for the 200th vaporized asteroid (part 2).
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let map = this.parse(input);
      let mapWidth = map[0].length;
      let mapHeight = map.length;
      
      let pixelMap = new PixelMap(mapWidth, mapHeight);
      if (visualization) {
        this.visContainer.append(pixelMap.container);
        pixelMap.palette[asteroidColorIndex] = asteroidColor;
        pixelMap.palette[bestMonitoringLocationColorIndex] = bestMonitoringLocationColor;
        pixelMap.palette[detectedAsteroidColorIndex] = detectedAsteroidColor;
      }

      let asteroids = [];
      for (let y = 0; y < mapHeight; y++) {
        for (let x = 0; x < mapWidth; x++) {
          if (map[y][x] != 0)
            asteroids.push(new Vector2D(x, y));
        }
      }

      // Lines of sight groups
      // [
      //   [[asteroids on the same line of sight], [...], [...], ... ], lines of sight for a monitoring location
      //   [[...], [...], [...], ... ],
      //   ...
      // ]
      let lineOfSightGroups = [];
      for (let monitoringLocation of asteroids) {
        lineOfSightGroups.push([]);
        for (let asteroid of asteroids.filter(e => e != monitoringLocation).map(e => e.clone().subtract(monitoringLocation))) {
          let sameLineOfSightFound = false;
          for (let i = 0; i < lineOfSightGroups[lineOfSightGroups.length - 1].length; i++) {
            let detectedAsteroid = lineOfSightGroups[lineOfSightGroups.length - 1][i][0];
            // Asteroids are on the same line of sight if the are on the same horizontal or vertical line or have coordinates that are multiples of each other
            if ((asteroid.x == 0 && detectedAsteroid.x == 0 && Math.sign(asteroid.y) == Math.sign(detectedAsteroid.y))
                || (asteroid.y == 0 && detectedAsteroid.y == 0 && Math.sign(asteroid.x) == Math.sign(detectedAsteroid.x))
                || (asteroid.x != 0 && detectedAsteroid.x != 0 && asteroid.y != 0 && detectedAsteroid.y != 0
                  && asteroid.x / detectedAsteroid.x == asteroid.y / detectedAsteroid.y && asteroid.x / detectedAsteroid.x > 0)) {

              sameLineOfSightFound = true;
              if (asteroid.manhattanLength() < detectedAsteroid.manhattanLength())
                lineOfSightGroups[lineOfSightGroups.length - 1][i].push(asteroid);
            }
          }
          if (!sameLineOfSightFound)
            lineOfSightGroups[lineOfSightGroups.length - 1].push([asteroid]);
        }
      }

      let maxNumberOfLinesOfSightInGroup = Math.max(...lineOfSightGroups.map(e => e.length));
      let bestMonitoringLocations = asteroids.filter((e, i) => lineOfSightGroups[i].length == maxNumberOfLinesOfSightInGroup);
      if (bestMonitoringLocations.length > 1)
        throw new Error("More than one monitoring location has the maximum number of detected asteroids.");

      let bestMonitoringLocationIndex = lineOfSightGroups.findIndex(e => e.length == maxNumberOfLinesOfSightInGroup);
      let bestMonitoringLocation = asteroids[bestMonitoringLocationIndex];

      // Sort asteroids in the lines of sight by distance
      lineOfSightGroups.forEach(group => group.forEach(linesOfSigh => linesOfSigh.sort((a, b) => a.manhattanLength() - b.manhattanLength())));

      if (part == 1) {
        if (visualization) {
          pixelMap.drawPixel(bestMonitoringLocation.x, bestMonitoringLocation.y, bestMonitoringLocationColorIndex);
          lineOfSightGroups[bestMonitoringLocationIndex].forEach(lineOfSight =>
            lineOfSight.forEach((e, i) => pixelMap.drawPixel(bestMonitoringLocation.x + e.x, bestMonitoringLocation.y + e.y, i == 0 ? detectedAsteroidColorIndex : asteroidColorIndex)));
        }

        return maxNumberOfLinesOfSightInGroup;
      }

      // Find 200th vaporized asteroid
      else {
        if (asteroids.length < 201)
          throw new Error("Too few asteroids");

        // Sort lines of sight from the pointing up clockwise
        let linesOfSight = lineOfSightGroups[bestMonitoringLocationIndex];
        let priority = (x, y) => {
          let value = Math.atan2(x, -y);
          if (value < 0)
            value += 2 * Math.PI;
          return value;
        };
        linesOfSight.sort((a, b) => priority(a[0].x, a[0].y) - priority(b[0].x, b[0].y));

        if (visualization) {
          pixelMap.draw(map);
          pixelMap.drawPixel(bestMonitoringLocation.x, bestMonitoringLocation.y, bestMonitoringLocationColorIndex);
        }
        
        let vaporizedAsteroid;
        for (let i = 0, lineOfSightIndex = 0; i < 200; i++) {
          if (this.isStopping)
            return;

          for (; linesOfSight[lineOfSightIndex].length == 0; lineOfSightIndex = (lineOfSightIndex + 1) % linesOfSight.length);
          vaporizedAsteroid = linesOfSight[lineOfSightIndex][0];
          linesOfSight[lineOfSightIndex] = linesOfSight[lineOfSightIndex].slice(1);
          lineOfSightIndex++;

          if (visualization) {
            pixelMap.drawPixel(bestMonitoringLocation.x + vaporizedAsteroid.x, bestMonitoringLocation.y + vaporizedAsteroid.y, detectedAsteroidColorIndex);
            await delay(10);
            pixelMap.drawPixel(bestMonitoringLocation.x + vaporizedAsteroid.x, bestMonitoringLocation.y + vaporizedAsteroid.y, 0);
          }
        }

        return (bestMonitoringLocation.x + vaporizedAsteroid.x) * 100 + bestMonitoringLocation.y + vaporizedAsteroid.y;
      }
    }
    
    finally {
      this.isSolving = false;
    }
  }

  /**
   * Stops solving the puzzle.
   */
  async stopSolving() {
    this.isStopping = true;
    while (this.isSolving)
      await(delay(10));
    this.isStopping = false;
  }
}