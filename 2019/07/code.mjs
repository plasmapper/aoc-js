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
   * Finds the highest signal that can be sent to the thrusters (part 1).
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number} Highest signal that can be sent to the thrusters (part 1).
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let intcode = this.parse(input);

      let visConsole = new Console();
      if (visualization)
        this.visContainer.append(visConsole.container);

      let amplifiers = new Array(5).fill(0).map(e => intcode.clone());
      let phaseSettingValues = new Array(amplifiers.length).fill(0).map((e, i) => part == 1 ? i : 5 + i);
      let phaseSettingPermutations = phaseSettingValues.reduce(permutations =>
        permutations.map(permutation => phaseSettingValues.filter(e => permutation.indexOf(e) < 0).map(e => [...permutation, e])).flat(), [[]]);

      let maxThrust = Number.MIN_SAFE_INTEGER;
      let phaseSettingsForMaxThrust = phaseSettingPermutations[0];

      for (let phaseSettings of phaseSettingPermutations) {
        let thrust;

        // No feedback
        if (part == 1) {
          for (let i = 0; i < amplifiers.length; i++) {
            amplifiers[i].reset();
            amplifiers[i].input.push(phaseSettings[i]);
            amplifiers[i].input.push(i == 0 ? 0 : amplifiers[i - 1].output[0]);
            amplifiers[i].run();

            if (amplifiers[i].output.length != 1)
              throw new Error("Amplifier output is not valid");
          }

          thrust = amplifiers[amplifiers.length - 1].output[0];
        }

        // With feedback
        else {
          amplifiers.forEach((amplifier, i) => {
            amplifier.reset();
            // Pause programs when output contains data
            amplifier.pausePredicate = () => amplifier.output.length > 0;
            amplifier.input.push(phaseSettings[i]);
          });
          amplifiers[0].input.push(0);

          while (!amplifiers.every(e => e.state == IntcodeState.HALTED)) {
            for (let i = 0; i < amplifiers.length; i++) {
              if (amplifiers.state != IntcodeState.HALTED)
                amplifiers[i].run();
              amplifiers[(i + 1) % amplifiers.length].input.push(...amplifiers[i].output);
              if (i == amplifiers.length - 1 && amplifiers[i].output.length > 0)
                thrust = amplifiers[i].output[0];
              amplifiers[i].output = [];
            }
          }

          if (thrust == undefined)
            throw new Error("Last amplifier produced no output");
        }

        if (thrust > maxThrust) {
          maxThrust = thrust;
          phaseSettingsForMaxThrust = phaseSettings;
        }
      }

      if (visualization) {
        visConsole.addLine(`Phase setting sequence: ${phaseSettingsForMaxThrust.join(",")}.`);
        visConsole.addLine(`Max thrust: <span class="highlighted">${maxThrust}</span>.`);
      }

      return maxThrust;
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