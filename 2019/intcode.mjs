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
  }

  /**
   * Runs the program.
   */
  run() {
    let instructionPointer = 0;

    while (1) {
      if (instructionPointer >= this.memory.length)
        throw new Error("Unexpected end of memory");

      let opcode = this.memory[instructionPointer];
      let parameters;
      switch (opcode) {
        // Add
        case 1:
          if (instructionPointer + 3 >= this.memory.length)
            throw new Error("Unexpected end of memory");
          parameters = this.memory.slice(instructionPointer + 1, instructionPointer + 4);
          if (parameters.some(e => e >= this.memory.length))
            throw new Error("Parameter points outside memory");
          this.memory[parameters[2]] = this.memory[parameters[0]] + this.memory[parameters[1]];
          instructionPointer += 4;
          break;
        
        // Multiply
        case 2:
          if (instructionPointer + 3 >= this.memory.length)
            throw new Error("Unexpected end of memory");
          parameters = this.memory.slice(instructionPointer + 1, instructionPointer + 4);
          this.memory[parameters[2]] = this.memory[parameters[0]] * this.memory[parameters[1]];
          instructionPointer += 4;
          break;
        
        // Halt
        case 99:
          return;

        default:
          throw new Error(`Unknown opcode ${this.memory[instructionPointer]}`);
      }
    }
  }
}