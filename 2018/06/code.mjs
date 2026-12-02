import { delay, Console, PixelMap, Vector2D } from "../../utility.mjs";

const coordinateColor = "#ffffff";

export default class {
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
   * @returns {Vector2D[]} Coordinates.
   */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let coordinates = input.trim().split(/\r?\n/).map((line, index) => {
      let match = line.match(/^(\d+), (\d+)$/);
      if (match == null)
        throw new Error(`Invalid data in line ${index + 1}`);
      return new Vector2D(parseInt(match[1]), parseInt(match[2]));
    });

    consoleLine.innerHTML += " done.";
    return coordinates;
  }

  /**
   * Finds the size of the largest noninfinite area around a coordinate (part 1) or size of the area with a specified maximum total distance to all coordinates (part 2).
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number} Size of the largest noninfinite area around a coordinate (part 1) or size of the area with a specified maximum total distance to all coordinates (part 2).
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let coordinates = this.parse(input);
      let maxTotalDistance = coordinates.length < 10 ? (32 - 1) : (10000 - 1);

      let mapWidth = coordinates.reduce((acc, e) => Math.max(acc, e.x), 0) + 1;
      let mapHeight = coordinates.reduce((acc, e) => Math.max(acc, e.y), 0) + 1;

      // Expand the map so that there is an empty border for part 1 and enough space for the area with a specified maximum total distance to all coordinates for part 2
      let mapExpansionTopLeft, mapExpansionBottomRight;
      if (part == 1) {
        mapExpansionTopLeft = new Vector2D(1, 1);
        mapExpansionBottomRight = new Vector2D(1, 1);
      }
      else {
        mapExpansionTopLeft = new Vector2D(
          Math.max(0, Math.ceil(maxTotalDistance / coordinates.length) - 
          Math.min(...new Array(mapWidth).fill(0).map((e, i) => coordinates.reduce((acc, e) => acc + new Vector2D(i, 0).subtract(e).manhattanLength(), 0)))),
          Math.max(0, Math.ceil(maxTotalDistance / coordinates.length) - 
          Math.min(...new Array(mapHeight).fill(0).map((e, i) => coordinates.reduce((acc, e) => acc + new Vector2D(0, i).subtract(e).manhattanLength(), 0)))));
        mapExpansionBottomRight = new Vector2D(
          Math.max(0, Math.ceil(maxTotalDistance / coordinates.length) - 
          Math.min(...new Array(mapWidth).fill(0).map((e, i) => coordinates.reduce((acc, e) => acc + new Vector2D(i, mapHeight - 1).subtract(e).manhattanLength(), 0)))),
          Math.max(0, Math.ceil(maxTotalDistance / coordinates.length) - 
          Math.min(...new Array(mapHeight).fill(0).map((e, i) => coordinates.reduce((acc, e) => acc + new Vector2D(mapWidth - 1, i).subtract(e).manhattanLength(), 0)))));
      }
      coordinates = coordinates.map(e => new Vector2D(e.x + mapExpansionTopLeft.x, e.y + mapExpansionTopLeft.y));
      mapWidth += mapExpansionTopLeft.x + mapExpansionBottomRight.x;
      mapHeight += mapExpansionTopLeft.y + mapExpansionBottomRight.y;
      
      let pixelMap = new PixelMap(mapWidth, mapHeight);
      let coordinateColorIndex;
      if (visualization) {
        this.visContainer.append(pixelMap.container);
        for (let i = 1; i <= coordinates.length; i++)
          pixelMap.palette[i] = `rgb(0, ${i / coordinates.length * 200 + 50}, 0)`;
        pixelMap.palette[coordinateColorIndex = coordinates.length + 1] = coordinateColor;
      }

      // Draw areas around coordinates and calculate their area
      if (part == 1) {
        let areaSizes = new Array(coordinates.length).fill(0);
        for (let x = 0; x < mapWidth; x++) {
          for (let y = 0; y < mapHeight; y++) {
            let minDistance, secondMinDistance, minDistanceCoordinateIndex = -1;
            for (let i = 0; i < coordinates.length; i++) {
              let distance = new Vector2D(x, y).subtract(coordinates[i]).manhattanLength();
              if (minDistance == undefined || distance <= minDistance) {
                secondMinDistance = minDistance;
                minDistance = distance;
                minDistanceCoordinateIndex = i;
              }
            }

            if (secondMinDistance == undefined || secondMinDistance > minDistance) {
              if (visualization) {
                if (minDistance == 0)
                  pixelMap.drawPixel(x, y, coordinateColorIndex);
                else
                  pixelMap.drawPixel(x, y, minDistanceCoordinateIndex + 1);
              }

              if (areaSizes[minDistanceCoordinateIndex] != undefined) {
                if (x == 0 || y == 0 || x == mapWidth - 1 || y == mapHeight - 1)
                  areaSizes[minDistanceCoordinateIndex] = undefined;
                else
                  areaSizes[minDistanceCoordinateIndex]++;
              }
            }
          }
        }

        return areaSizes.reduce((acc, e) => e != undefined ? Math.max(acc, e): acc, 0);
      }

      // Draw area within the maximum total distance to all coordinates
      else {
        let areaSize = 0;
        for (let x = 0; x < mapWidth; x++) {
          for (let y = 0; y < mapHeight; y++) {
            if (coordinates.reduce((acc, e) => acc + new Vector2D(x, y).subtract(e).manhattanLength(), 0) <= maxTotalDistance) {
              if (visualization)
                pixelMap.drawPixel(x, y, 1);
              areaSize++;
            }
          }
        }

        if (visualization) {
          for (let coordinate of coordinates)
            pixelMap.drawPixel(coordinate.x, coordinate.y, coordinateColorIndex);
        }

        return areaSize;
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