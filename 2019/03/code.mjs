import { delay, Console, Vector2D } from "../../utility.mjs";

const positionColorIndex = 1;
const positionColor = "#ffff00";
const pathColorIndex = 2;
const pathColor = "#ffffff";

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
   * @returns {Vector2D[][]} Instructions.
   */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let instructions = input.trim().split(/\r?\n/).map((line, index) => line.split(",").map(instruction => {
      let match = instruction.match(/^([LRUD])(\d+)$/);
      if (match == null)
        throw new Error(`Invalid data in line ${index + 1}`);
      if (match[1] == "L")
        return new Vector2D(-parseInt(match[2]), 0);
      if (match[1] == "R")
        return new Vector2D(parseInt(match[2]), 0);
      if (match[1] == "U")
        return new Vector2D(0, -parseInt(match[2]));
      if (match[1] == "D")
        return new Vector2D(0, parseInt(match[2]));
    }));

    if (instructions.length != 2)
      throw new Error("Invalid input data");

    consoleLine.innerHTML += " done.";
    return instructions;
  }

  /**
   * Finds the Manhattan distance from the central port to the closest intersection (part 1) or the fewest combined number of steps the wires must take to reach an intersection (part 2).
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number} Manhattan distance from the central port to the closest intersection (part 1) or the fewest combined number of steps the wires must take to reach an intersection (part 2).
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let instructions = this.parse(input);

      let visConsole = new Console();
      if (visualization)
        this.visContainer.append(visConsole.container);
      
      // Find full paths
      let paths = instructions.map(moves => {
        let location = new Vector2D(0, 0);
        let path = [];
        for (let move of moves) {
          let direction = new Vector2D(Math.sign(move.x), Math.sign(move.y));
          let distance = Math.abs(move.x + move.y);
          for (let i = 0; i < distance; i++) {
            location.add(direction);
            path.push(location.clone());
          }
        }
        return path;
      });

      let firstPathLocationSet = new Set(paths[0].map(e => `${e.x},${e.y}`));
      let intersections = paths[1].filter(e => firstPathLocationSet.has(`${e.x},${e.y}`));

      // Find the Manhattan distance from the central port to the closest intersection
      if (part == 1) {
        let minDistance = Math.min(...intersections.map(e => e.manhattanLength()));
        if (visualization)
          visConsole.addLine(`Distance from the central port to the closest intersection: <span class="highlighted">${minDistance}</span>.`);
        return minDistance;
      }

      // Find the fewest combined number of steps the wires must take to reach an intersection
      else {
        let minCombinedSteps = Math.min(...intersections.map(l1 => paths[0].findIndex(l2 => l1.equals(l2)) + paths[1].findIndex(l2 => l1.equals(l2)))) + 2;
        if (visualization)
          visConsole.addLine(`Fewest combined number of steps to an intersection: <span class="highlighted">${minCombinedSteps}</span>.`);
        return minCombinedSteps;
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