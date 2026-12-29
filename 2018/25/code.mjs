import { delay, Console } from "../../utility.mjs";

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
    this.noPart2 = true;
  }
  
  /**
   * Parses the puzzle input.
   * @param {string} input Puzzle input.
   * @returns {number[][]} Points.
   */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let points = input.trim().split(/\r?\n/).map((line, index) => {
      let match;
      if ((match = line.match(/^(-?\d+),(-?\d+),(-?\d+),(-?\d+)$/)) == null)
        throw new Error(`Invalid data in line ${index + 1}`);
      return [parseInt(match[1]), parseInt(match[2]), parseInt(match[3]), parseInt(match[4])];
    });

    consoleLine.innerHTML += " done.";
    return points;
  }

  /**
   * Finds the number of constellations.
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number} Number of constellations.
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let points = this.parse(input);

      let visConsole = new Console();
      if (visualization)
        this.visContainer.append(visConsole.container);

      let constellations = [];

      for (let point of points) {
        // Find existing constellations that contain the point (have points with Manhattan distance of no more than 3 from this point)
        let constellationsContainingThePoint = constellations.filter(constellation => constellation.some(p => p.reduce((acc, e, i) => acc + Math.abs(e - point[i]), 0) <= 3));

        // Add constellations that contain the point as one new constellation to other constellations
        constellations = [...constellations.filter(e => constellationsContainingThePoint.indexOf(e) < 0), [...constellationsContainingThePoint.flat(), point]];
      }

      if (visualization) {
        for (let i = 0; i < constellations.length; i++) {
          visConsole.addLine(`Constellation ${i + 1}:`);
          constellations[i].forEach(e => visConsole.addLine(`  ${e.join(",")}`));
        }
        visConsole.addLine();
      }

      return constellations.length;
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