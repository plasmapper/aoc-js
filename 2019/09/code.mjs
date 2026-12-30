import { delay, Console } from "../../utility.mjs";
import { Intcode, IntcodeState } from "../intcode.mjs";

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
   * @returns {Intcode} Intcode.
   */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let memory = input.trim().split(",").map(e => {
      if (isNaN(e))
        throw new Error("Invalid input data");
      return parseInt(e);
    });

    consoleLine.innerHTML += " done.";
    return new Intcode(memory);
  }

  /**
   * Finds the BOOST keycode (part 1) or the coordinates of the distress signal (part 2).
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number} BOOST keycode (part 1) or the coordinates of the distress signal (part 2).
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let intcode = this.parse(input);

      let visConsole = new Console();
      if (visualization)
        this.visContainer.append(visConsole.container);

      intcode.input.push(part == 1 ? 1 : 2);
      intcode.run();

      if (intcode.output.length != 1)
        throw new Error("Invalid program output");

      if (visualization)
        visConsole.addLine(`${part == 1 ? "BOOST keycode" : "Coordinates of the distress signal"}: <span class="highlighted">${intcode.output[0]}</span>.`)

      return intcode.output[0];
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