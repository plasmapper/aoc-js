import { delay, Console, PixelMap, Vector2D } from "../../utility.mjs";

const selectorColorIndex = 20;
const selectorColor = "#ffffff";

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
   * @returns {number} Grid serial number.
   */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let line = input.trim();
    if (isNaN(line))
      throw new Error("Invalid input data")

    consoleLine.innerHTML += " done.";
    return parseInt(line);
  }

  /**
   * Finds the X,Y coordinate of the top-left fuel cell of the 3x3 square with the largest total power (part 1) or the X,Y,size identifier of the square with the largest total power (part 2).
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {string} X,Y coordinate of the top-left fuel cell of the 3x3 square with the largest total power (part 1) or the X,Y,size identifier of the square with the largest total power (part 2).
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let gridSerialNumber = this.parse(input);
      let mapSize = 300;
      let mapWidth = mapSize + 2;
      let mapHeight = mapSize + 2;
      let maxPowerLevel = 9 - 5;
      let minPowerLevel = 0 - 5;
      
      let pixelMap = new PixelMap(mapWidth, mapHeight);
      if (visualization) {
        this.visContainer.append(pixelMap.container);
        for (let i = minPowerLevel; i <= maxPowerLevel; i++)
          pixelMap.palette[i - minPowerLevel + 1] = `rgb(0, ${(i - minPowerLevel) / (maxPowerLevel - minPowerLevel) * 200 + 50}, 0)`;
        pixelMap.palette[selectorColorIndex] = selectorColor;
      }

      // Calculate power levels
      for (let x = 1; x <= mapSize; x++) {
        for (let y = 1; y <= mapSize; y++) {
          let rackId = x + 10;
          let powerLevel = Math.floor((rackId * y + gridSerialNumber) * rackId / 100) % 10 - 5;
          pixelMap.drawPixel(x, y, powerLevel - minPowerLevel + 1);
        }
      }

      // Find the square with the largest total power (size is fixed to 3x3 for part 1)
      let squareSizes = part == 1 ? [1, 2, 3] : new Array(mapSize).fill(0).map((e, i) => i + 1);

      let maxTotalPower = minPowerLevel * mapSize * mapSize;
      let maxTotalPowerCoordinates = new Vector2D(1, 1);
      let maxTotalPowerSize = 1;
      let maxTotalPowerSquareIsNotUnique = false;

      // Maps with a total power for a previous size square, vertical line ((x, y) to (x, y+prevSize-1)) and horizontal line ((x, y) to (x+prevSize-2, y) or 0 for prevSize = 1)
      let squareTotalPowerMap = [], verticalLineTotalPowerMap = [], horizontalLineTotalPowerMap = [];
      for (let y = 0; y < mapHeight; y++) {
        squareTotalPowerMap.push(new Array(mapWidth).fill(0));
        verticalLineTotalPowerMap.push(new Array(mapWidth).fill(0));
        horizontalLineTotalPowerMap.push(new Array(mapWidth).fill(0));
      }

      for (let size of squareSizes) {
        for (let x = 1; x <= mapSize - size + 1; x++) {
          for (let y = 1; y <= mapSize - size + 1; y++) {
            let totalPower, verticalLineTotalPower, horizontalLineTotalPower;
            if (size == 1) {
              totalPower = pixelMap.image[y][x] - 1 + minPowerLevel;
              verticalLineTotalPower = totalPower;
              horizontalLineTotalPower = 0;
            }
            else {
              verticalLineTotalPower = verticalLineTotalPowerMap[y][x + size - 1] + (pixelMap.image[y + size - 1][x + size - 1] - 1 + minPowerLevel);
              horizontalLineTotalPower = horizontalLineTotalPowerMap[y + size - 1][x] + (pixelMap.image[y + size - 1][x + size - 2] - 1 + minPowerLevel);
              totalPower = squareTotalPowerMap[y][x] + verticalLineTotalPower + horizontalLineTotalPower;
            }
            squareTotalPowerMap[y][x] = totalPower;
            verticalLineTotalPowerMap[y][x + size - 1] = verticalLineTotalPower;
            horizontalLineTotalPowerMap[y + size - 1][x] = horizontalLineTotalPower;

            if (part == 2 || size == 3) {
              if (totalPower == maxTotalPower)
                maxTotalPowerSquareIsNotUnique = true;
              if (totalPower > maxTotalPower) {
                maxTotalPower = totalPower;
                maxTotalPowerCoordinates = new Vector2D(x, y);
                maxTotalPowerSize = size;
                maxTotalPowerSquareIsNotUnique = false;
              }
            }
          }
        }
      }

      if (maxTotalPowerSquareIsNotUnique)
        throw new Error ("Square with the largest total power is not unique");

      if (visualization) {
        let x = maxTotalPowerCoordinates.x;
        let y = maxTotalPowerCoordinates.y;
        for (let i = -1; i <= maxTotalPowerSize; i++) {
          pixelMap.drawPixel(x - 1, y + i, selectorColorIndex);
          pixelMap.drawPixel(x + maxTotalPowerSize, y + i, selectorColorIndex);
          pixelMap.drawPixel(x + i, y - 1, selectorColorIndex);
          pixelMap.drawPixel(x + i, y + maxTotalPowerSize, selectorColorIndex);
        }
      }

      return `${maxTotalPowerCoordinates.x},${maxTotalPowerCoordinates.y}${part == 1 ? `` : `,${maxTotalPowerSize}`}`;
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