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
   * Finds the value in register 0 after the program executes with register 0 starting with 0 (part 1) or 1 (part 2).
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number} Value in register 0 after the program executes with register 0 starting with 0 (part 1) or 1 (part 2).
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let timeTravelDevice = this.parse(input);
      if (part == 2)
        timeTravelDevice.registers[0] = 1;

      let visConsole = new Console();
      if (visualization)
        this.visContainer.append(visConsole.container);

      timeTravelDevice.executeInstructions();

      if (visualization) {
        for (let i = 0; i < timeTravelDevice.registers.length; i++) {
          visConsole.addLine(`Register ${i}: ${timeTravelDevice.registers[i]}.`);
          if (i == 0)
            visConsole.lines[visConsole.lines.length - 1].classList.add("highlighted");
        }
      }

      return timeTravelDevice.registers[0];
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