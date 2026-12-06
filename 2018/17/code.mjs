import { delay, Console, PixelMap, Vector2D } from "../../utility.mjs";

const clayColorIndex = 1;
const clayColor = "#999999";
const waterwayColorIndex = 2;
const waterwayColor = "#0000ff";
const waterColorIndex = 3;
const waterColor = "#0000aa";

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
   * @returns {Vector2D[][]} Clay areas.
   */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let clayAreas = input.trim().split(/\r?\n/).map((line, index) => {
      let match = line.match(/^([xy])=(\d+), ([xy])=(\d+)..(\d+)$/);
      if (match == null)
        throw new Error(`Invalid data in line ${index + 1}`);

      if (match[1] == "x" && match[3] == "y")
        return [new Vector2D(parseInt(match[2]), parseInt(match[4])), new Vector2D(parseInt(match[2]), parseInt(match[5]))];
      if (match[1] == "y" && match[3] == "x")
        return [new Vector2D(parseInt(match[4]), parseInt(match[2])), new Vector2D(parseInt(match[5]), parseInt(match[2]))];

      throw new Error(`Invalid data in line ${index + 1}`);
    });

    consoleLine.innerHTML += " done.";
    return clayAreas;
  }

  /**
   * Finds the number of tiles the water can reach within the range of y values in the scan (part 1) number of tiles with water at rest (part 2).
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number} Number of tiles the water can reach within the range of y values in the scan (part 1) number of tiles with water at rest (part 2).
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let clayAreas = this.parse(input);
      let waterSource = new Vector2D(500, 0);

      let mapMinX = Math.min(...clayAreas.map(e => Math.min(e[0].x, e[1].x))) - 1;
      let mapMaxX = Math.max(...clayAreas.map(e => Math.max(e[0].x, e[1].x))) + 1;
      let mapMinY = Math.min(...clayAreas.map(e => Math.min(e[0].y, e[1].y)));
      let mapMaxY = Math.max(...clayAreas.map(e => Math.max(e[0].y, e[1].y)));

      let mapWidth = mapMaxX - mapMinX + 1;
      let mapHeight = mapMaxY + 1;
      waterSource.x -= mapMinX

      let pixelMap = new PixelMap(mapWidth, mapHeight);
      if (visualization) {
        this.visContainer.append(pixelMap.container);
        pixelMap.palette[clayColorIndex] = clayColor;
        pixelMap.palette[waterColorIndex] = waterColor;
        pixelMap.palette[waterwayColorIndex] = waterwayColor;
      }

      for (let clayArea of clayAreas) {
        let x1 = clayArea[0].x, y1 = clayArea[0].y, x2 = clayArea[1].x, y2 = clayArea[1].y;
        for (let x = x1, y = y1; x != x2 || y != y2; x += Math.sign(x2 - x1), y += Math.sign(y2 - y1)) {
          pixelMap.drawPixel(x - mapMinX, y, clayColorIndex);
        }
        pixelMap.drawPixel(x2 - mapMinX, y2, clayColorIndex);
      }
      pixelMap.drawPixel(waterSource.x, waterSource.y, waterwayColorIndex);

      // Current waterways as arrays of coordinates
      let waterways = [[waterSource]];

      while (waterways.length > 0) {
          if (this.isStopping)
            return;

        let newWaterways = [];
        for (let waterway of waterways) {
          let currentPoint = waterway[waterway.length - 1];
          if (pixelMap.image[currentPoint.y][currentPoint.x] == waterwayColorIndex) {
            if (currentPoint.y < mapHeight - 1) {
              // Water moves further down
              if (pixelMap.image[currentPoint.y + 1][currentPoint.x] == 0) {
                let nextPoint = currentPoint.clone();
                nextPoint.y++;
                pixelMap.drawPixel(nextPoint.x, nextPoint.y, waterwayColorIndex);
                waterway.push(nextPoint);
                newWaterways.push(waterway);
              }

              // Water fills the level
              else if (pixelMap.image[currentPoint.y + 1][currentPoint.x] == clayColorIndex || pixelMap.image[currentPoint.y + 1][currentPoint.x] == waterColorIndex) {
                // Check if the level is limited by clay
                let x1 = currentPoint.x;
                for (; pixelMap.image[currentPoint.y][x1 - 1] != clayColorIndex
                  && (pixelMap.image[currentPoint.y + 1][x1] == clayColorIndex || pixelMap.image[currentPoint.y + 1][x1] == waterColorIndex); x1--);
                let x2 = currentPoint.x;
                for (; pixelMap.image[currentPoint.y][x2 + 1] != clayColorIndex
                  && (pixelMap.image[currentPoint.y + 1][x2] == clayColorIndex || pixelMap.image[currentPoint.y + 1][x2] == waterColorIndex); x2++);
                
                // If limited, fill it with water
                if (pixelMap.image[currentPoint.y][x1 - 1] == clayColorIndex && pixelMap.image[currentPoint.y][x2 + 1] == clayColorIndex) {
                  for (let x = x1; x <= x2; x++)
                    pixelMap.drawPixel(x, currentPoint.y, waterColorIndex);
                  waterway.splice(waterway.length - 1, 1);
                  newWaterways.push(waterway);
                }
                
                // If not limited, fill it with waterway
                else {
                  for (let x = x1; x <= x2; x++)
                    pixelMap.drawPixel(x, currentPoint.y, waterwayColorIndex);
                  if (pixelMap.image[currentPoint.y + 1][x1] == 0) {
                    let newWaterway = waterway.slice();
                    newWaterway.push(new Vector2D(x1, currentPoint.y));
                    newWaterways.push(newWaterway);
                  }
                  if (pixelMap.image[currentPoint.y + 1][x2] == 0) {
                    let newWaterway = waterway.slice();
                    newWaterway.push(new Vector2D(x2, currentPoint.y));
                    newWaterways.push(newWaterway);
                  }
                }
              }
              else {
                // If next step down is already a waterway then current waterway does nothing and stops
              }
            }
          }
          else {
            waterway.splice(waterway.length - 1, 1);
            newWaterways.push(waterway);
          }
        }

        waterways = newWaterways;

        if (visualization)
          await delay(1);
      }

      // Dry the waterways
      if (part == 2) {
        for (let x = 0; x < mapWidth; x++) {
          for (let y = 0; y < mapHeight; y++) {
            if (pixelMap.image[y][x] == waterwayColorIndex)
              pixelMap.drawPixel(x, y, 0);
          }
        }
      }

      let numberOfTiles = 0;
      for (let y = mapMinY; y < mapHeight; y++)
        numberOfTiles += pixelMap.image[y].reduce((acc, e) => acc + ((e == waterColorIndex || e == waterwayColorIndex) ? 1 : 0), 0);
      
      return numberOfTiles;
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