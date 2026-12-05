import { delay, Console, PixelMap, Vector2D } from "../../utility.mjs";

const treeColorIndex = 1;
const treeColor = "#00aa00";
const squareColorIndex = 2;
const squareColor = "#ffffff";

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
      if (!/^[\.\#]+$/.test(line))
        throw new Error(`Invalid data in line ${index + 1}`);
      return line.split("").map(e => e == "#" ? treeColorIndex : 0);
    });

    consoleLine.innerHTML += " done.";
    return map;
  }

  /**
   * Finds the number of squares with trees in the corners without rotation (part 1) or with rotation (part 2).
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number} Number of squares with trees in the corners without rotation (part 1) or with rotation (part 2).
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let map = this.parse(input);
      let mapWidth = map[0].length;
      let mapHeight = map.length;

      let solConsole = this.solConsole;
      let solConsoleLine = solConsole.addLine();

      let pixelMap = new PixelMap(mapWidth, mapHeight);
      if (visualization) {
        this.visContainer.append(pixelMap.container);
        pixelMap.palette[treeColorIndex] = treeColor;
        pixelMap.palette[squareColorIndex] = squareColor;
        pixelMap.draw(map);
      }

      let trees = [];
      for (let y = 0; y < mapHeight; y++) {
        for (let x = 0; x < mapWidth; x++) {
          if (map[y][x] != 0)
            trees.push(new Vector2D(x, y));
        }
      }

      // Find all squares
      let numberOfSquares = 0;
      // First corner tree (top-left or the topmost in case of a rotated square)
      for (let ti1 = 0; ti1 < trees.length; ti1++) {
        let x0 = trees[ti1].x, y0 = trees[ti1].y;
        // Second corner tree
        for (let ti2 = ti1 + 1; ti2 < trees.length && (part == 2 || trees[ti2].y == y0); ti2++) {
          if (this.isStopping)
            return;

          if (trees[ti2].x > x0) {
            let dx = trees[ti2].x - x0, dy = trees[ti2].y - y0;
            let corners = [new Vector2D(x0 + dx - dy, y0 + dy + dx), new Vector2D(x0 - dy, y0 + dx)];
            if (corners.every(e => e.x >= 0 && e.x < mapWidth && e.y >= 0 && e.y < mapHeight && map[e.y][e.x] != 0)) {
              numberOfSquares++;

              if (visualization) {
                corners = [new Vector2D(x0, y0), new Vector2D(x0 + dx, y0 + dy), ...corners];
                pixelMap.drawLine(corners[0], corners[1], squareColorIndex);
                pixelMap.drawLine(corners[1], corners[2], squareColorIndex);
                pixelMap.drawLine(corners[2], corners[3], squareColorIndex);
                pixelMap.drawLine(corners[3], corners[0], squareColorIndex);

                solConsoleLine.innerHTML = `Number of squares: ${numberOfSquares}.`;
                await delay(1);

                pixelMap.drawLine(corners[0], corners[1], map);
                pixelMap.drawLine(corners[1], corners[2], map);
                pixelMap.drawLine(corners[2], corners[3], map);
                pixelMap.drawLine(corners[3], corners[0], map);
              }
            }
          }
        }
      }
    
      return numberOfSquares;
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