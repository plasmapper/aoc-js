let opcodes = ["addr", "addi", "mulr", "muli", "banr", "bani", "borr", "bori", "setr", "seti", "gtir", "gtri", "gtrr", "eqir", "eqri", "eqrr"];

/**
 * Time travel device class.
 */
export class TimeTravelDevice {
  constructor() {
    /**
     * Samples.
     * @type {TimeTravelDeviceSample[]}
     */
    this.samples = [];
    /**
     * Instructions.
     * @type {TimeTravelDeviceInstruction[]}
     */
    this.instructions = [];
    /**
     * Registers.
     * @type {number[]}
     */
    this.registers = [0, 0, 0, 0, 0, 0];
    /**
     * Instruction pointer register index.
     * @type {number}
     */
    this.instructionPointerRegisterIndex = -1;
    /**
     * Saved registers.
     * @type {number[]}
     */
    this.savedRegisters = [];
  }

  /**
   * Parses the time travel device samples to the samples array.
   * @param {string} data Samples data.
   */
  parseSamples(data) {
    this.samples = data.trim().split(/\r?\n\r?\n/).map((block, index) => {
      let lines = block.split(/\r?\n/);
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
      return new TimeTravelDeviceSample(registersBefore, opcodeNumber, operands, registersAfter);
    });
  }

  /**
   * Parses the time travel device isntructions to the instructions array.
   * @param {string} data Instructions data.
   */
  parseInstructions(data) {
    data.trim().split(/\r?\n/).forEach((line, index) => {
      let match;
      if (index == 0 && (match = line.match(/^#ip (\d)$/)) != null)
        this.instructionPointerRegisterIndex = parseInt(match[1]);
      else {
        if ((match = line.match(/^(\d+|[a-z]+) (\d+) (\d+) (\d+)$/)) == null)
          throw new Error(`Invalid data in line ${index + 1}`);
        this.instructions.push(new TimeTravelDeviceInstruction(isNaN(match[1]) ? match[1] : parseInt(match[1]), [parseInt(match[2]), parseInt(match[3]), parseInt(match[4])]));
      }
    });

    // Replace the algorithms with one instruction
    let registerPermutations = [[]];
    let indexArray = new Array(this.registers.length).fill(0).map((e, i) => i).filter(e => e != this.instructionPointerRegisterIndex && e != 0);
    for (let i = 0; i < this.registers.length - 2; i++)
      registerPermutations = registerPermutations.map(permutation => indexArray.filter(e => permutation.indexOf(e) < 0).map(e => [...permutation, e])).flat();

    let algorithms = [
      // Calculation of the sum of factors
      new TimeTravelDeviceAlgorithm([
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
      ], "fact", [0, 1, 2, 3]),

      // Division by 256
      new TimeTravelDeviceAlgorithm([
        [["seti", 0, "", "2"]],
        [["addi", "2", 1, "3"]],
        [["muli", "3", 256, "3"]],
        [["gtrr", "3", "4", "3"]],
        [["addr", "3", "1", "1"], ["addr", "1", "3", "1"]],
        [["addi", "1", 1, "1"]],
        [["seti", 25, "", "1"]],
        [["addi", "2", 1, "2"]],
        [["seti", 17, "", "1"]],
        [["setr", "2", "", "4"]]
      ], "div256", [2]),
    ];

    for (let algorithm of algorithms) {
      for (let permutation of registerPermutations) {
        for (let i = 0; i <= this.instructions.length - algorithm.instructions.length; i++) {
          if (algorithm.instructions.every((instructions, j) =>
            instructions.some(instruction =>
              this.instructions[i + j].opcode == instruction[0] && this.instructions[i + j].operands.every((operand, k) => instruction[k + 1] == ""
                || (typeof instruction[k + 1] === "string"
                    && operand == (parseInt(instruction[k + 1]) == 0 ? 0 : (parseInt(instruction[k + 1]) == 1 ? this.instructionPointerRegisterIndex : permutation[parseInt(instruction[k + 1]) - 2])))
                || (typeof instruction[k + 1] === "number" && operand == instruction[k + 1]))
          ))) {
            this.instructions[i] = new TimeTravelDeviceInstruction(algorithm.opcode, algorithm.operands.map(e => permutation[e]));
            for (let j = 1; j < algorithm.instructions.length; j++)
              this.instructions[i + j] = new TimeTravelDeviceInstruction("nop");
          }
        }
      }
    }

    // Saving possible exit values of a register
    if (this.instructions.length >= 3 && this.instructions[this.instructions.length - 3].opcode == "eqrr"
        && (this.instructions[this.instructions.length - 3].operands[0] == 0 || this.instructions[this.instructions.length - 3].operands[1] == 0)
        && this.instructions[this.instructions.length - 2].opcode == "addr"
        && this.instructions[this.instructions.length - 2].operands[2] == this.instructionPointerRegisterIndex
        && ((this.instructions[this.instructions.length - 2].operands[0] == this.instructionPointerRegisterIndex
          && this.instructions[this.instructions.length - 2].operands[1] == this.instructions[this.instructions.length - 3].operands[2])
        || (this.instructions[this.instructions.length - 2].operands[1] == this.instructionPointerRegisterIndex
          && this.instructions[this.instructions.length - 2].operands[0] == this.instructions[this.instructions.length - 3].operands[2]))) {
      this.instructions[this.instructions.length - 3] = new TimeTravelDeviceInstruction("save", [
        this.instructions[this.instructions.length - 3].operands[0] == 0 ? this.instructions[this.instructions.length - 3].operands[1] : this.instructions[this.instructions.length - 3].operands[0],
        this.instructionPointerRegisterIndex
      ]);
      this.instructions[this.instructions.length - 2] = new TimeTravelDeviceInstruction("nop");
    }
  }
  
  /**
   * Finds possible opcodes for samples.
   * @returns {string[][]}
   */
  findPossibleOpcodesForSamples() {
    return this.samples.map(sample => opcodes.filter(opcode =>
        new TimeTravelDeviceInstruction(opcode, sample.operands).execute(sample.registersBefore).every((e, i) => e == sample.registersAfter[i])
    ));
  }

  /**
   * Determines opcodes from samples.
   * @returns {Map<number, string>} Opcode number/string map.
   */
  determineOpcodesFromSamples() {
    let opcodeMap = new Map();
    let possibleOpcodesForSamples = this.findPossibleOpcodesForSamples();

    // Find possible opcodes for each opcode number as an intersection of possibilities from the samples
    for (let i = 0; i < this.samples.length; i++) {
      let opcodeNumber = this.samples[i].opcodeNumber;
      let possibleOpcodes = possibleOpcodesForSamples[i];
      let previousPossibleOpcodes = opcodeMap.get(opcodeNumber);
      if (previousPossibleOpcodes == undefined)
        opcodeMap.set(opcodeNumber, possibleOpcodes);
      else
        opcodeMap.set(opcodeNumber, previousPossibleOpcodes.filter(e => possibleOpcodes.indexOf(e) >= 0));
    }

    // Remove defined opcodes (those that are the only possibilities for an opcode number) from the possibilities of other opcode numbers
    // Repeat until all opcodes are defined
    let done = false;
    while (!done) {
      done = true;
      let definedOpcodes = [...opcodeMap.entries()].filter(e => e[1].length == 1).map(e => e[1][0]);
      for (let opcodeMapEntry of opcodeMap.entries()) {
        if (opcodeMapEntry[1].length > 1) {
          let length = opcodeMapEntry[1].length;
          opcodeMapEntry[1] = opcodeMapEntry[1].filter(e => definedOpcodes.indexOf(e) < 0)
          opcodeMap.set(opcodeMapEntry[0], opcodeMapEntry[1]);
          if (opcodeMapEntry[1].length != length)
            done = false;
        }
      }
    }

    if ([...opcodeMap.entries()].some(e => e[1].length > 1))
      throw new Error(`Not all opcode numbers are associated with a single opcode`);

    [...opcodeMap.entries()].forEach(e => opcodeMap.set(e[0], e[1][0]));

    return opcodeMap;
  }

  /**
   * Executes the instructions.
   */
  executeInstructions() {
    for (let instructionPointer = 0; instructionPointer < this.instructions.length; instructionPointer++) {
      if (this.instructionPointerRegisterIndex >= 0)
        this.registers[this.instructionPointerRegisterIndex] = instructionPointer;

      this.registers = this.instructions[instructionPointer].execute(this.registers, this.savedRegisters);

      if (this.instructionPointerRegisterIndex >= 0)
        instructionPointer = this.registers[this.instructionPointerRegisterIndex];
    }
  }
}

/**
 * Time travel device sample class.
 */
export class TimeTravelDeviceSample {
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
 * Time travel device instruction class.
 */
class TimeTravelDeviceInstruction {
  /**
   * @param {string|number} opcode Opcode.
   * @param {number[]} operands Operands.
   */
  constructor(opcode, operands) {
    /**
     * Opcode.
     * @type {string|number}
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
   * @param {number[]} savedRegisters Saved registers.
   * @returns {number[]} registers Registers after the instruction. 
   */
  execute(registers, savedRegisters) {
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
      case "div256":
        registers[this.operands[0]] = Math.floor(registers[this.operands[0]] / 256);
        break;
      case "save":
        let value = registers[this.operands[0]];
        if (savedRegisters.indexOf(value) < 0)
          savedRegisters.push(value);
        else
          registers[this.operands[1]] += 2;
        break;
      case "nop":
        break;
      default:
        throw new Error(`Unknown opcode "${this.opcode}"`);
      }

    return registers;    
  }
}

/**
 * Time travel device algorithm class.
 */
class TimeTravelDeviceAlgorithm {
  /**
   * @param {number|string[][][]} instructions Instructions.
   * @param {string} opcode Opcode.
   * @param {number[]} operands Operands.
   */
  constructor(instructions, opcode, operands) {
    /**
     * Instructions.
     * @type {number|string[][][]}
     */
    this.instructions = instructions;
    /**
     * Opcode.
     * @type {string}
     */
    this.opcode = opcode;
    /**
     * Operands.
     * @type {number[]}
     */
    this.operands = operands;
  }
}