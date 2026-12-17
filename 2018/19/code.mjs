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
   * instructionPointerRegister: number,
   * program: Instruction[]
   * }} Instruction pointer register and program.
   */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let instructionPointerRegister;
    let program = [];
    input.trim().split(/\r?\n/).forEach((line, index) => {
      let match;
      if (index == 0) {
        if ((match = line.match(/^#ip (\d)$/)) == null)
          throw new Error(`Invalid data in line ${index + 1}`);
        instructionPointerRegister = parseInt(match[1]);
      }
      else {
        if ((match = line.match(/^([a-z]+) (\d+) (\d+) (\d+)$/)) == null)
          throw new Error(`Invalid data in line ${index + 1}`);
        program.push(new Instruction(match[1], [parseInt(match[2]), parseInt(match[3]), parseInt(match[4])]));
      }
    });

    consoleLine.innerHTML += " done.";
    return {instructionPointerRegister, program};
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

      let {instructionPointerRegister, program} = this.parse(input);
      let registers = [0, 0, 0, 0, 0, 0];
      if (part == 2)
        registers[0] = 1;

      // Replace the algorithm of the calculation of the sum of factors with one instruction
      let registerPermutations = [[]];
      let indexArray = new Array(registers.length).fill(0).map((e, i) => i).filter(e => e != instructionPointerRegister && e != 0);
      for (let i = 0; i < registers.length - 2; i++)
        registerPermutations = registerPermutations.map(permutation => indexArray.filter(e => permutation.indexOf(e) < 0).map(e => [...permutation, e])).flat();

      let algorithm = [
        [["seti", 1, "", "4"]],
        [["seti", 1, "", "2"]],
        [["mulr", "4", "2", "5"], ["mulr", "2", "4", "5"]],
        [["eqrr", "5", "3", "5"], ["eqrr", "3", "5", "5"]],
        [["addr", "5", "1", "1"], ["addr", "1", "5", "1"]],
        [["addi", "1", 1, "1"]],
        [["addr", "4", "0", "0"], ["addr", "0", "4", "0"]],
        [["addi", "2", 1, "2"]],
        [["gtrr", "2", "3", "5"]],
        [["addr", "1", "5", "1"], ["addr", "5", "1", "1"]],
        [["seti", 2, "", "1"]],
        [["addi", "4", 1, "4"]],
        [["gtrr", "4", "3", "5"]],
        [["addr", "5", "1", "1"], ["addr", "1", "5", "1"]],
        [["seti", 1, "", "1"]]
      ];

      for (let permutation of registerPermutations) {
        for (let i = 0; i <= program.length - algorithm.length; i++) {
          if (algorithm.every((instructions, j) =>
            instructions.some(instruction =>
              program[i + j].opcode == instruction[0] && program[i + j].operands.every((operand, k) => instruction[k + 1] == ""
                || (typeof instruction[k + 1] === "string"
                    && operand == (parseInt(instruction[k + 1]) == 0 ? 0 : (parseInt(instruction[k + 1]) == 1 ? instructionPointerRegister : permutation[parseInt(instruction[k + 1]) - 2])))
                || (typeof instruction[k + 1] === "number" && operand == instruction[k + 1]))
          ))) {
            program[i] = new Instruction("fact", [permutation[0], permutation[1], permutation[2], permutation[3]]);
            for (let j = 1; j < algorithm.length; j++)
              program[i + j] = new Instruction("nop", [0, 0, 0]);
          }
        }
      }
      
      let visConsole = new Console();
      if (visualization)
        this.visContainer.append(visConsole.container);
      
      for (let instructionPointer = 0; instructionPointer < program.length; instructionPointer++) {
        registers[instructionPointerRegister] = instructionPointer;
        let instruction = program[instructionPointer];
        registers = instruction.execute(registers);
        instructionPointer = registers[instructionPointerRegister];
      }

      if (visualization) {
        for (let i = 0; i < registers.length; i++) {
          visConsole.addLine(`Register ${i}: ${registers[i]}.`);
          if (i == 0)
            visConsole.lines[visConsole.lines.length - 1].classList.add("highlighted");
        }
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
      case "fact":
        let sumOfFactors = 0;
        for (let i = 1; i <= registers[this.operands[1]]; i++) {
          if (registers[this.operands[1]] % i == 0)
            sumOfFactors += i;
        }
        registers[0] = sumOfFactors;
        registers[this.operands[0]] = registers[this.operands[1]] + 1;
        registers[this.operands[2]] = registers[this.operands[1]] + 1;
        registers[this.operands[3]] = 1;
        break;
      case "nop":
        break;
      default:
        throw new Error(`Unknown opcode "${this.opcode}"`);
      }

    return registers;    
  }
}