import { delay, Console, PixelMap, Vector2D } from "../../utility.mjs";

const treeColorIndex = 1;
const treeColor = "#00aa00";
const lumberyardColorIndex = 2;
const lumberyardColor = "#ffffff";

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
   * @returns {number[][]} Map.
   */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let map = input.trim().split(/\r?\n/).map((line, index, lines) => {
      if (line.length != lines[0].length)
        throw new Error(`Invalid length of line ${index + 1}`);
      if (!/^[\.\#\|]+$/.test(line))
        throw new Error(`Invalid data in line ${index + 1}`);
      return line.split("").map(e => e == "#" ? lumberyardColorIndex : (e == "|" ? treeColorIndex : 0));
    });

    consoleLine.innerHTML += " done.";
    return map;
  }

  /**
   * Finds the total resource value of the lumber collection area after 10 (part 1) or 1000000000 (part 2) minutes.
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number} Total resource value of the lumber collection area after 10 (part 1) or 1000000000 (part 2) minutes.
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let map = this.parse(input);
      let mapWidth = map[0].length;
      let mapHeight = map.length;

      let numberOfMinutes = part == 1 ? 10 : 1000000000;

      let solConsole = this.solConsole;
      let solConsoleLine;
      let pixelMap = new PixelMap(mapWidth, mapHeight);
      if (visualization) {
        solConsole.addLine(`Number of minutes: ${numberOfMinutes}.`);
        solConsoleLine = solConsole.addLine();
        this.visContainer.append(pixelMap.container);
        pixelMap.palette[treeColorIndex] = treeColor;
        pixelMap.palette[lumberyardColorIndex] = lumberyardColor;
      }

      pixelMap.draw(map);

      let mapMinuteMap = new Map();
      for (let minute = 1; minute <= numberOfMinutes; minute++) {
        if (this.isStopping)
          return;

        if (visualization)
          solConsoleLine.innerHTML = `Minute: ${minute}.`;
        map = pixelMap.image.map(e => e.slice());

        for (let x = 0; x < mapWidth; x++) {
          for (let y = 0; y < mapHeight; y++) {
            // Find neighbors
            let neighbors = [new Vector2D(1, 0), new Vector2D(1, 1), new Vector2D(0, 1), new Vector2D(-1, 1),
              new Vector2D(-1, 0), new Vector2D(-1, -1), new Vector2D(0, -1), new Vector2D(1, -1)].map(e => e.add(new Vector2D(x, y)))
              .filter(e => e.x >= 0 && e.x < mapWidth && e.y >= 0 && e.y < mapHeight)
              .map(e => map[e.y][e.x]);

            // An open acre becomes filled with trees if three or more adjacent acres contain trees
            if (map[y][x] == 0) {
              if (neighbors.reduce((acc, e) => acc + (e == treeColorIndex ? 1 : 0) ,0) >= 3)
                pixelMap.drawPixel(x, y, treeColorIndex);
            }
            // An acre filled with trees becomes a lumberyard if three or more adjacent acres are lumberyards
            else if (map[y][x] == treeColorIndex) {
              if (neighbors.reduce((acc, e) => acc + (e == lumberyardColorIndex ? 1 : 0) ,0) >= 3)
                pixelMap.drawPixel(x, y, lumberyardColorIndex);
            }
            // An acre containing a lumberyard becomes open if it is not adjacent to at least one lumberyard and at least one acre containing trees
            else {
              if (!neighbors.some(e => e == lumberyardColorIndex) || !neighbors.some(e => e == treeColorIndex))
                pixelMap.drawPixel(x, y, 0);
            }
          }
        }

        // Check if the map is the same as before
        if (part == 2) {
          let mapAsString = pixelMap.image.reduce((acc, line) => acc + line.join(""), "");
          let previousMinuteWithSameMap = mapMinuteMap.get(mapAsString);
          if (previousMinuteWithSameMap != undefined) {
            let previousMinuteWithSameMapAsFinal = (numberOfMinutes - minute) % (minute - previousMinuteWithSameMap) + previousMinuteWithSameMap;
            let finalMapAsArray = mapMinuteMap.entries().find(e => e[1] == previousMinuteWithSameMapAsFinal)[0].split("").map(e => parseInt(e));
            let totalResourceValue = finalMapAsArray.reduce((acc, e) => acc + (e == treeColorIndex ? 1 : 0), 0)
              * finalMapAsArray.reduce((acc, e) => acc + (e == lumberyardColorIndex ? 1 : 0), 0);

            if (visualization) {
              solConsoleLine.innerHTML = `Map after ${minute} minute${minute == 1 ? "" : "s"} is the same as after `
                +`${previousMinuteWithSameMap} minute${previousMinuteWithSameMap == 1 ? "" : "s"}.`;
              solConsole.addLine(`After ${numberOfMinutes} minutes it will be the same as after `
                +`${previousMinuteWithSameMapAsFinal} minute${previousMinuteWithSameMapAsFinal == 1 ? "" : "s"} `
                + `(total resource value: ${totalResourceValue}).`);
            }

            return totalResourceValue;
          }
          else {
            mapMinuteMap.set(mapAsString, minute);
          }
        }

        if (visualization)
          await delay(part == 1 ? 200 : 1);
      }

      return pixelMap.image.reduce((acc, line) => acc + line.reduce((lineAcc, e) => lineAcc + (e == treeColorIndex ? 1 : 0), 0), 0)
        * pixelMap.image.reduce((acc, line) => acc + line.reduce((lineAcc, e) => lineAcc + (e == lumberyardColorIndex ? 1 : 0), 0), 0);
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