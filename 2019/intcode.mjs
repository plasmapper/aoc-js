/**
 * Intcode class.
 */
export class Intcode {
  /**
   * @param {number[]} memory 
   */
  constructor(memory) {
    /**
     * Memory.
     * @type {number[]}
     */
    this.memory = memory;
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
  }

  /**
   * Runs the program.
   */
  run() {
    while (1) {
      if (this.instructionPointer >= this.memory.length)
        throw new Error("Unexpected end of memory");

      let opcode = this.memory[this.instructionPointer];
      let parameters;
      switch (opcode % 100) {
        // Add
        case 1:
          parameters = this.decodeParameters([0, 0, 1]);
          this.memory[parameters[2]] = parameters[0] + parameters[1];
          this.instructionPointer += 4;
          break;
        
        // Multiply
        case 2:
          parameters = this.decodeParameters([0, 0, 1]);
          this.memory[parameters[2]] = parameters[0] * parameters[1];
          this.instructionPointer += 4;
          break;
        
        // Input
        case 3:
          if (this.input.length == 0)
            throw new Error("Program input is empty");
          parameters = this.decodeParameters([1]);
          this.memory[parameters[0]] = this.input.shift();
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
          this.memory[parameters[2]] = parameters[0] < parameters[1] ? 1 : 0;
          this.instructionPointer += 4;
          break;

        // Equals
        case 8:
          parameters = this.decodeParameters([0, 0, 1]);
          this.memory[parameters[2]] = parameters[0] == parameters[1] ? 1 : 0;
          this.instructionPointer += 4;          
          break;

        // Halt
        case 99:
          return;

        default:
          throw new Error(`Unknown opcode ${this.memory[this.instructionPointer]}`);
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
    
    let opcode = Math.floor(this.memory[this.instructionPointer] / 100);
    let parameters = [];
    for (let i = 0; i < parameterTypes.length; i++) {
      let parameterType = parameterTypes[i];
      let parameter = this.memory[this.instructionPointer + 1 + i];
      let parameterMode = opcode % 10;

      // Position mode
      if (parameterMode == 0) {
        if (parameter < 0 || parameter >= this.memory.length)
          throw new Error("Parameter points outside memory");
        
        // Source
        if (parameterType == 0)
          parameters.push(this.memory[parameter]);
        // Destination
        else
          parameters.push(parameter);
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
}