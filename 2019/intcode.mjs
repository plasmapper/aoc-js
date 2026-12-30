/**
 * Intcode class.
 */
export class Intcode {
  /**
   * @param {number[]} initialMemory Initial memory.
   */
  constructor(initialMemory) {
    /**
     * Initial memory.
     * @type {number[]}
     */
    this.initialMemory = initialMemory;
    /**
     * Memory.
     * @type {Map<number,number>}
     */
    this.memory = new Map();
    initialMemory.forEach((e, i) => this.memory.set(i, e));
    /**
     * Instruction pointer.
     * @type {number}
     */
    this.instructionPointer = 0;
    /**
     * Input.
     * @type {number[]}
     */
    this.input = [];
    /**
     * Output.
     * @type {number[]}
     */
    this.output = [];
    /**
     * State.
     * @type {IntcodeState}
     */
    this.state = IntcodeState.RESET;
    /**
     * Pause predicate.
     * @type {function():boolean}
     */
    this.pausePredicate = () => false;
    /**
     * Relative base.
     * @type {number}
     */
    this.relativeBase = 0;
  }

  /**
   * Resets the Intcode to initial memory, instruction pointer 0 and empty input and output.
   */
  reset() {
    this.memory = new Map();
    this.initialMemory.forEach((e, i) => this.memory.set(i, e));
    this.instructionPointer = 0;
    this.input = [];
    this.output = [];
    this.state = IntcodeState.RESET;
    this.relativeBase = 0;
  }

  /**
   * Clones the Intcode.
   * @returns {Intcode} Copy of the Intcode.
   */
  clone() {
    let newIntcode = new Intcode(this.initialMemory.slice());
    newIntcode.memory = new Map(this.memory);
    newIntcode.instructionPointer = this.instructionPointer;
    newIntcode.input = this.input.slice();
    newIntcode.output = this.output.slice();
    newIntcode.state = this.state;
    newIntcode.pausePredicate = this.pausePredicate;
    newIntcode.relativeBase = this.relativeBase;
    return newIntcode;
  } 

  /**
   * Runs the program.
   */
  run() {
    if (this.state != IntcodeState.RESET && this.state != IntcodeState.PAUSED)
      return;

    this.state = IntcodeState.RUNNING;

    while (1) {
      if (this.instructionPointer >= this.memory.length)
        throw new Error("Unexpected end of memory");

      if (this.pausePredicate()) {
        this.state = IntcodeState.PAUSED;
        return;
      }

      let opcode = this.readMemory(this.instructionPointer);
      let parameters;
      switch (opcode % 100) {
        // Add
        case 1:
          parameters = this.decodeParameters([0, 0, 1]);
          this.writeMemory(parameters[2], parameters[0] + parameters[1]);
          this.instructionPointer += 4;
          break;
        
        // Multiply
        case 2:
          parameters = this.decodeParameters([0, 0, 1]);
          this.writeMemory(parameters[2], parameters[0] * parameters[1]);
          this.instructionPointer += 4;
          break;
        
        // Input
        case 3:
          if (this.input.length == 0)
            throw new Error("Program input is empty");
          parameters = this.decodeParameters([1]);
          this.writeMemory(parameters[0], this.input.shift());
          this.instructionPointer += 2;
          break;

        // Output
        case 4:
          parameters = this.decodeParameters([0]);
          this.output.push(parameters[0]);
          this.instructionPointer += 2;
          break;

        // Jump if true
        case 5:
          parameters = this.decodeParameters([0, 0]);
          if (parameters[0] != 0)
            this.instructionPointer = parameters[1];
          else
            this.instructionPointer += 3;
          break;

        // Jump if false
        case 6:
          parameters = this.decodeParameters([0, 0]);
          if (parameters[0] == 0)
            this.instructionPointer = parameters[1];
          else
            this.instructionPointer += 3;
          break;

        // Less than
        case 7:
          parameters = this.decodeParameters([0, 0, 1]);
          this.writeMemory(parameters[2], parameters[0] < parameters[1] ? 1 : 0);
          this.instructionPointer += 4;
          break;

        // Equals
        case 8:
          parameters = this.decodeParameters([0, 0, 1]);
          this.writeMemory(parameters[2], parameters[0] == parameters[1] ? 1 : 0);
          this.instructionPointer += 4;          
          break;

        // Relative base offset
        case 9:
          parameters = this.decodeParameters([0]);
          this.relativeBase += parameters[0];
          this.instructionPointer += 2;          
          break;

        // Halt
        case 99:
          this.state = IntcodeState.HALTED;
          return;

        default:
          throw new Error(`Unknown opcode ${opcode}`);
      }
    }
  }

  /**
   * Decodes parameters.
   * @param {number[]} parameterTypes Parameter types (0 - source, 1 - destination).
   * @returns {number[]} Parameters (source parameters as values, destination parameters as positions).
   */
  decodeParameters(parameterTypes) {
    if (this.instructionPointer + parameterTypes.length >= this.memory.length)
      throw new Error("Unexpected end of memory");
    
    let opcode = Math.floor(this.readMemory(this.instructionPointer) / 100);
    let parameters = [];
    for (let i = 0; i < parameterTypes.length; i++) {
      let parameterType = parameterTypes[i];
      let parameter = this.readMemory(this.instructionPointer + 1 + i);
      let parameterMode = opcode % 10;

      // Position or relative mode
      if (parameterMode == 0 || parameterMode == 2) {
        let position = parameterMode == 0 ? parameter : this.relativeBase + parameter;
        if (position < 0 || position >= this.memory.length)
          throw new Error("Parameter points outside memory");
        
        // Source
        if (parameterType == 0)
          parameters.push(this.readMemory(position));
        // Destination
        else
          parameters.push(position);
      }

      // Immediate mode
      else if (parameterMode == 1) {
        // Source
        if (parameterType == 0)
          parameters.push(parameter);
        // Destination
        else
          throw new Error(`Write destination parameter is in immediate mode`);
      }

      else
        throw new Error(`Unknown parameter mode ${parameterMode}`);

      opcode = Math.floor(opcode / 10);
    }

    return parameters;
  }

  /**
   * Reads from memory.
   * @param {number} address Address.
   * @returns {number} Data.
   */
  readMemory(address) {
    if (address < 0)
      throw new Error("Memory address must not be negative");
    let data = this.memory.get(address);
    return data == undefined ? 0 : data;
  }

  /**
   * Writes to memory.
   * @param {number} address Address.
   * @param {number} data Data.
   */
  writeMemory(address, data) {
    if (address < 0)
      throw new Error("Memory address must not be negative");
    this.memory.set(address, data);
  }
}

export const IntcodeState = Object.freeze({
  RESET: 0,
  RUNNING: 0,
  PAUSED: 1,
  HALTED: 2
});