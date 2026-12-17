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
  }
  
  /**
   * Parses the puzzle input.
   * @param {string} input Puzzle input.
   * @returns {{
   * samples: Sample[],
   * program: number[][]
   * }} Samples and program.
   */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let samples = [];
    let program = [];
    input.trim().split(/\r?\n\r?\n/).filter(e => e != "").forEach((block, blockIndex, blocks) => {
      let lines = block.split(/\r?\n/);
      if (blockIndex < blocks.length - 1) {
        if (lines.length != 3)
          throw new Error(`Invalid data in block ${blockIndex + 1}`);
        let match;
        if ((match = lines[0].match(/^Before: \[(\d+), (\d+), (\d+), (\d+)\]$/)) == null)
          throw new Error(`Invalid data in block ${blockIndex + 1} line 1`);
        let registersBefore = [parseInt(match[1]), parseInt(match[2]), parseInt(match[3]), parseInt(match[4])];
        if ((match = lines[1].match(/^(\d+) (\d+) (\d+) (\d+)$/)) == null)
          throw new Error(`Invalid data in block ${blockIndex + 1} line 2`);
        let opcodeNumber = parseInt(match[1]);
        let operands = [parseInt(match[2]), parseInt(match[3]), parseInt(match[4])];
        if ((match = lines[2].match(/^After:  \[(\d+), (\d+), (\d+), (\d+)\]$/)) == null)
          throw new Error(`Invalid data in block ${blockIndex + 1} line 3`);
        let registersAfter = [parseInt(match[1]), parseInt(match[2]), parseInt(match[3]), parseInt(match[4])];
        samples.push(new Sample(registersBefore, opcodeNumber, operands, registersAfter))
      }
      else {
        lines.forEach((line, lineIndex) => {
          let match;
          if ((match = line.match(/^(\d+) (\d+) (\d+) (\d+)$/)) == null)
            throw new Error(`Invalid data in block ${blockIndex + 1} line ${lineIndex + 1}`);
          program.push([parseInt(match[1]), parseInt(match[2]), parseInt(match[3]), parseInt(match[4])]);
        });
      }
    });

    consoleLine.innerHTML += " done.";
    return {samples, program};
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

      let {samples, program} = this.parse(input);

      let visConsole = new Console();
      if (visualization)
        this.visContainer.append(visConsole.container);

      let opcodes = ["addr", "addi", "mulr", "muli", "banr", "bani", "borr", "bori", "setr", "seti", "gtir", "gtri", "gtrr", "eqir", "eqri", "eqrr"];

      let numberOfSamplesWithThreeOrMorePossibleOpcodes = 0;
      let opcodeNumbersAndPossibleOpcodes = [];
      let maxOpcodeNumber = 0;
      for (let sample of samples) {
        maxOpcodeNumber = Math.max(maxOpcodeNumber, sample.opcodeNumber);
        // Find possible opcodes for the sample
        let possibleOpcodes = opcodes.filter(opcode =>
          new Instruction(opcode, sample.operands).execute(sample.registersBefore).every((e, i) => e == sample.registersAfter[i]));
        
        if (part == 1 && visualization) {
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

        // All opcodes should be possible for part 2
        if (possibleOpcodes.length > 0)
          opcodeNumbersAndPossibleOpcodes.push({opcodeNumber: sample.opcodeNumber, possibleOpcodes: possibleOpcodes});
        else if (part == 2)
          throw new Error(`No possible opcodes for opcode number ${sample.opcodeNumber}`);

        if (possibleOpcodes.length >= 3)
          numberOfSamplesWithThreeOrMorePossibleOpcodes++;
      }

      if (part == 1)
        return numberOfSamplesWithThreeOrMorePossibleOpcodes;

      let opcodesByNumber = [];
      for (let i = 0; i <= maxOpcodeNumber; i++)
        opcodesByNumber.push([]);

      // Find possible opcodes for each opcode number as an intersection of possibilities from the samples
      for (let {opcodeNumber, possibleOpcodes} of opcodeNumbersAndPossibleOpcodes) {
        if (opcodesByNumber[opcodeNumber].length == 0)
          opcodesByNumber[opcodeNumber] = possibleOpcodes;
        else {
          opcodesByNumber[opcodeNumber] = opcodesByNumber[opcodeNumber].filter(e => possibleOpcodes.indexOf(e) >= 0);
          if (opcodesByNumber[opcodeNumber].length == 0)
            throw new Error(`No possible opcodes for opcode number ${opcodeNumber}`);
        }
      }

      // Remove defined opcodes (those that are the only possibilities for an opcode number) from the possibilities of other opcode numbers
      // Repeat until al opcodes are defined
      let done = false;
      while (!done) {
        done = true;
        let definedOpcodes = opcodesByNumber.filter(e => e.length == 1).map(e => e[0]);
        for (let i = 0; i <= maxOpcodeNumber; i++) {
          let opcodesLength = opcodesByNumber[i].length;
          if (opcodesLength > 1)
            opcodesByNumber[i] = opcodesByNumber[i].filter(e => definedOpcodes.indexOf(e) < 0);
          if (opcodesByNumber[i].length != opcodesLength)
            done = false;
        }
      }

      // Check that all opcodes are defined
      if (opcodesByNumber.some(e => e.length > 1))
        throw new Error(`Not all opcode numbers are associated with a single opcode`);

      if (visualization) {
        visConsole.addLine("Opcodes:");
        for (let i = 0; i < opcodesByNumber.length; i++) {
          if (opcodesByNumber[i].length > 0)
            visConsole.addLine(`${i}: ${opcodesByNumber[i][0]}`);
        }
      }

      // Execute program
      let registers = [0, 0, 0, 0];
      for (let programLine of program) {
        let opcodeNumber = programLine[0];
        if (opcodeNumber >= opcodesByNumber.length || opcodesByNumber[opcodeNumber].length == 0)
          throw new Error(`Unknown opcode number ${opcodeNumber}`);
        registers = new Instruction(opcodesByNumber[opcodeNumber][0], [programLine[1], programLine[2], programLine[3]]).execute(registers);
      }

      if (visualization) {
        visConsole.addLine();
        visConsole.addLine(`Registers after the program:`)
        visConsole.addLine(`[<span class="highlighted">${registers[0]}</span>, `
          +`${registers[1]}, ${registers[2]}, ${registers[3]}].`);
      }

      return registers[0];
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

class Sample {
  /**
   * @param {number[]} registersBefore Registers before the instruction.
   * @param {number} opcodeNumber Opcode number.
   * @param {number} operands Operands
   * @param {number[]} registersAfter Registers after the instruction.
   */
  constructor(registersBefore, opcodeNumber, operands, registersAfter) {
    /**
     * Registers before the instruction.
     * @type {number[]}
     */
    this.registersBefore = registersBefore;
    /**
     * Opcode number.
     * @type {number}
     */
    this.opcodeNumber = opcodeNumber;
    /**
     * Operands.
     * @type {number[]}
     */
    this.operands = operands;
    /**
     * Registers after the instruction.
     * @type {number[]}
     */
    this.registersAfter = registersAfter;
  }  
}

/**
 * Puzzle instruction class.
 */
class Instruction {
  /**
   * @param {string} opcode Opcode.
   * @param {number[]} operands Operands.
   */
  constructor(opcode, operands) {
    /**
     * Opcode.
     * @type {number}
     */
    this.opcode = opcode;
    /**
     * Operands.
     * @type {number[]}
     */
    this.operands = operands;
  }

  /**
   * Executes the instruction on given registers.
   * @param {number[]} registers Registers before the instruction.
   * @returns {number[]} registers Registers after the instruction. 
   */
  execute(registers) {
    registers = registers.slice();
    switch(this.opcode) {
      case "addr":
        registers[this.operands[2]] = registers[this.operands[0]] + registers[this.operands[1]];
        break;
      case "addi":
        registers[this.operands[2]] = registers[this.operands[0]] + this.operands[1];
        break;
      case "mulr":
        registers[this.operands[2]] = registers[this.operands[0]] * registers[this.operands[1]];
        break;
      case "muli":
        registers[this.operands[2]] = registers[this.operands[0]] * this.operands[1];
        break;
      case "banr":
        registers[this.operands[2]] = registers[this.operands[0]] & registers[this.operands[1]];
        break;
      case "bani":
        registers[this.operands[2]] = registers[this.operands[0]] & this.operands[1];
        break;
      case "borr":
        registers[this.operands[2]] = registers[this.operands[0]] | registers[this.operands[1]];
        break;
      case "bori":
        registers[this.operands[2]] = registers[this.operands[0]] | this.operands[1];
        break;
      case "setr":
        registers[this.operands[2]] = registers[this.operands[0]];
        break;
      case "seti":
        registers[this.operands[2]] = this.operands[0];
        break;
      case "gtir":
        registers[this.operands[2]] = this.operands[0] > registers[this.operands[1]] ? 1 : 0;
        break;
      case "gtri":
        registers[this.operands[2]] = registers[this.operands[0]] > this.operands[1] ? 1 : 0;
        break;
      case "gtrr":
        registers[this.operands[2]] = registers[this.operands[0]] > registers[this.operands[1]] ? 1 : 0;
        break;
      case "eqir":
        registers[this.operands[2]] = this.operands[0] == registers[this.operands[1]] ? 1 : 0;
        break;
      case "eqri":
        registers[this.operands[2]] = registers[this.operands[0]] == this.operands[1] ? 1 : 0;
        break;
      case "eqrr":
        registers[this.operands[2]] = registers[this.operands[0]] == registers[this.operands[1]] ? 1 : 0;
        break;
      default:
        throw new Error(`Unknown opcode "${this.opcode}"`);
      }

    return registers;    
  }
}