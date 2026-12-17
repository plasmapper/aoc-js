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

    let blocks = input.trim().split(/\r?\n\r?\n/).filter(e => e != "");
    if (blocks.length < 2)
      throw new Error("Invalid input data");
    timeTravelDevice.parseSamples(blocks.slice(0, blocks.length - 1).join("\r\n\r\n"));
    timeTravelDevice.parseInstructions(blocks[blocks.length - 1]);

    consoleLine.innerHTML += " done.";
    return timeTravelDevice;
  }

  /**
   * Finds the number of samples in the puzzle input that behave like three or more opcodes (part 1) or value in register 0 after executing the test program (part 2).
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number} Number of samples in the puzzle input that behave like three or more opcodes (part 1) or value in register 0 after executing the test program (part 2).
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let timeTravelDevice = this.parse(input);

      let visConsole = new Console();
      if (visualization)
        this.visContainer.append(visConsole.container);

      if (part == 1) {
        // Find possible opcodes for samples
        let possibleOpcodesForSamples = timeTravelDevice.findPossibleOpcodesForSamples();
        if (visualization) {
          for (let i = 0; i < timeTravelDevice.samples.length; i++) {
            let sample = timeTravelDevice.samples[i];
            let possibleOpcodes = possibleOpcodesForSamples[i];
            visConsole.addLine(`[${sample.registersBefore.join(", ")}] -|${sample.opcodeNumber} ${sample.operands.join(" ")}|-> `
              + `[${sample.registersAfter.join(", ")}]`);
            if (possibleOpcodes.length == 0)
              visConsole.addLine("No possible opcodes.");
            else {
              visConsole.addLine(`Possible opcodes: ${possibleOpcodes.join(", ")} `
                + `(<span${possibleOpcodes.length >= 3 ? " class='highlighted'" : ""}>${possibleOpcodes.length}</span>).`);
            }
            visConsole.addLine();
          }
        }
        return possibleOpcodesForSamples.map(e => e.length).filter(e => e >= 3).length;
      }

      else {
        // Determine opcodes from samples and execute the instructions
        let opcodeMap = timeTravelDevice.determineOpcodesFromSamples();
        if (visualization) {
          visConsole.addLine("Opcodes:");
          for (let opcodeMapEntry of opcodeMap.entries()) {
              visConsole.addLine(`${opcodeMapEntry[0]}: ${opcodeMapEntry[1]}`);
          }
        }

        // Replace numbers with opcodes in instructions
        timeTravelDevice.instructions.forEach(e => {
          let opcode = opcodeMap.get(e.opcode);
          if (opcode == undefined)
            throw new Error(`Unknown opcode number ${e.opcode}`);
          e.opcode = opcode;
        });

        // Execute instructions
        timeTravelDevice.executeInstructions();

        if (visualization) {
          visConsole.addLine();
          visConsole.addLine(`Registers after the program:`)
          visConsole.addLine(`[<span class="highlighted">${timeTravelDevice.registers[0]}</span>, `
            +`${timeTravelDevice.registers[1]}, ${timeTravelDevice.registers[2]}, ${timeTravelDevice.registers[3]}].`);
        }

        return timeTravelDevice.registers[0];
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