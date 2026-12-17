import { delay, Console } from "../../utility.mjs";
import { TimeTravelDevice } from "../time-travel-device.mjs";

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
   * @returns {TimeTravelDevice} Time travel device.
   */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let timeTravelDevice = new TimeTravelDevice();
    timeTravelDevice.parseInstructions(input);

    consoleLine.innerHTML += " done.";
    return timeTravelDevice;
  }

  /**
   * Finds the lowest register 0 value that causes the program to halt after executing the fewest (part 1) or the most (part 2) instructions.
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number} Lowest register 0 value that causes the program to halt after executing the fewest (part 1) or the most (part 2) instructions.
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let timeTravelDevice = this.parse(input);

      let visConsole = new Console();
      if (visualization)
        this.visContainer.append(visConsole.container);

      timeTravelDevice.executeInstructions();

      if (visualization) {
        visConsole.addLine(`The lowest non-negative integer value for register 0 that causes the program to halt after executing the ${part == 1 ? "fewest" : "most"} instructions: `
          + `<span class="highlighted">${timeTravelDevice.savedRegisters[part == 1 ? 0 : timeTravelDevice.savedRegisters.length - 1]}</span>.`);
      }

      return part == 1 ? timeTravelDevice.savedRegisters[0] : timeTravelDevice.savedRegisters[timeTravelDevice.savedRegisters.length - 1];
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