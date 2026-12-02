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
   * @returns {number[]} IDs.
   */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    let instructions = input.trim();
    if (!/^[roygbv]+$/.test(instructions))
      throw new Error("Invalid input data");

    consoleLine.innerHTML += " done.";
    return instructions;
  }

  /**
   * Finds the distance the program causes the robot to travel (part 1) or the maximum distance the rearranged program causes the robot to travel (part 2).
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number} Distance the program causes the robot to travel (part 1) or the maximum distance the rearranged program causes the robot to travel (part 2).
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let instructions = this.parse(input);

      let visConsole = new Console();
      if (visualization)
        this.visContainer.append(visConsole.container);

      let waypoints = "roygbv";

      // Find distances bewteen all waypoints
      let distanceMap = new Map();
      for (let i = 0; i < waypoints.length; i++) {
        let waypointMap = new Map();
        for (let j = 0; j < waypoints.length; j++) {
          let distance = 1;
          for (; waypoints[(i + distance) % waypoints.length] != waypoints[j]; distance++);
          waypointMap.set(waypoints[j], distance);
        }
        distanceMap.set(waypoints[i], waypointMap);
      }

      let currentWaypoint = "r";
      let totalDistance = 0;

      // Find the distance the program causes the robot to travel
      if (part == 1) {
        for (let instruction of instructions.split("")) {
          let distance = distanceMap.get(currentWaypoint).get(instruction);
          totalDistance += distance;

          if (visualization)
            visConsole.addLine(`${currentWaypoint} -> ${instruction}: distance = ${distance} (total: ${totalDistance}).`)

          currentWaypoint = instruction;
        }
      }

      // Find the maximum distance the rearranged program causes the robot to travel (part 2)
      else {

        // Find the number of times each instruction is present in the program
        let instructionNumberOfTimesMap = new Map();
        for (let instruction of instructions.split("")) {
          if (instructionNumberOfTimesMap.has(instruction))
            instructionNumberOfTimesMap.set(instruction, instructionNumberOfTimesMap.get(instruction) + 1);
          else
            instructionNumberOfTimesMap.set(instruction, 1);
        }

        // Go through the instructions getting those that provide maximum distance first
        while (instructionNumberOfTimesMap.size) {
          let maxDistanceInstructionNumberOfTimesMapEntry = [...instructionNumberOfTimesMap.entries()]
            .sort((a, b) => distanceMap.get(currentWaypoint).get(b[0]) - distanceMap.get(currentWaypoint).get(a[0]))[0];
          let instruction = maxDistanceInstructionNumberOfTimesMapEntry[0];
          let numberOfTimes = maxDistanceInstructionNumberOfTimesMapEntry[1];
          let firstInstructionDistance = distanceMap.get(currentWaypoint).get(instruction);
          let distanceAfterFirstInstruction = (numberOfTimes - 1) * waypoints.length;
          let distance = firstInstructionDistance + distanceAfterFirstInstruction;

          if (visualization) {
            if (instruction == currentWaypoint) {
              visConsole.addLine(`${currentWaypoint} -> ${instruction}${numberOfTimes > 1 ? ` (${numberOfTimes} times)` : ""}:`);
              visConsole.addLine(`  distance = ${distance} (total: ${totalDistance + distance}).`);
            }
            else {
              visConsole.addLine(`${currentWaypoint} -> ${instruction}:`);
              visConsole.addLine(`  distance = ${firstInstructionDistance} (total: ${totalDistance + firstInstructionDistance}).`);
              if (numberOfTimes > 1) {
                visConsole.addLine(`${instruction} -> ${instruction}${numberOfTimes > 2 ? ` (${numberOfTimes - 1} times)` : ""}:`);
                visConsole.addLine(`  distance = ${distanceAfterFirstInstruction} (total: ${totalDistance + distance}).`);
              }
            }
          }

          totalDistance += distance;
          currentWaypoint = instruction;

          instructionNumberOfTimesMap.delete(maxDistanceInstructionNumberOfTimesMapEntry[0]);
        }
      }

      return totalDistance;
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