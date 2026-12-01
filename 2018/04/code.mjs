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
   * @returns {Guard[]} Guards.
   */
  parse(input) {
    let consoleLine = this.solConsole.addLine("Parsing...");

    // Date and time numbers are not checked for correctness   
    let records = input.trim().split(/\r?\n/).map((line, index) => {
      let match = line.match(/^\[(\d\d\d\d)\-(\d\d)\-(\d\d) (\d\d):(\d\d)\] (.+)$/);
      if (match == null)
        throw new Error(`Invalid data in line ${index + 1}`);
      return {fullText: line, dateTime: new DateTime(parseInt(match[1]), parseInt(match[2]), parseInt(match[3]),
        parseInt(match[4]), parseInt(match[5])), message: match[6]};
    }).sort((a, b) => DateTime.compare(a.dateTime, b.dateTime));

    let guards = [];
    let currentGuard;
    let guardAsleepDateTimeFrom;

    for (let record of records) {
      let match = record.message.match(/^Guard #(\d+) begins shift$/);
      if (match != null) {
        currentGuard = guards.find(e => e.number == parseInt(match[1]));
        if (currentGuard == undefined)
          guards.push(currentGuard = new Guard(parseInt(match[1])));
        guardAsleepDateTimeFrom = undefined;
      }
      else {
        if (record.message == "falls asleep") {
          if (currentGuard == undefined)
            throw new Error(`Unknown guard for record ${record.fullText}`);
          if (guardAsleepDateTimeFrom != undefined)
            throw new Error(`Guard is already asleep before record ${record.fullText}`);
          if (record.dateTime.hour != 0)
            throw new Error(`Hour should be 00 for record ${record.fullText}`);
          guardAsleepDateTimeFrom = record.dateTime;
        }
        else if (record.message == "wakes up") {
          if (currentGuard == undefined)
            throw new Error(`Unknown guard for record ${record.fullText}`);
          if (guardAsleepDateTimeFrom == undefined)
            throw new Error(`Guard is already awake before record ${record.fullText}`);
          if (record.dateTime.hour != 0)
            throw new Error(`Hour should be 00 for record ${record.fullText}`);
          if (guardAsleepDateTimeFrom.year != record.dateTime.year || guardAsleepDateTimeFrom.year != record.dateTime.year
              || guardAsleepDateTimeFrom.month != record.dateTime.month || guardAsleepDateTimeFrom.day != record.dateTime.day) {
            throw new Error(`Guard wakes up on another day in record ${record.fullText}`);
          }
          if (record.dateTime.minute <= guardAsleepDateTimeFrom.minute)
            throw new Error(`Minute should be greater than that of the previous record for record ${record.fullText}`);

          let guardAsleepDateTimeTo = record.dateTime.clone();
          guardAsleepDateTimeTo.minute--;
          currentGuard.totalNumberOfMinutesAsleep += guardAsleepDateTimeTo.minute - guardAsleepDateTimeFrom.minute + 1;
          for (let i = guardAsleepDateTimeFrom.minute; i <= guardAsleepDateTimeTo.minute; i++) {
            if (currentGuard.minuteTimesAsleepMap.has(i))
              currentGuard.minuteTimesAsleepMap.set(i, currentGuard.minuteTimesAsleepMap.get(i) + 1);
            else
              currentGuard.minuteTimesAsleepMap.set(i, 1);
          }
          guardAsleepDateTimeFrom = undefined;
        }
        else
          throw new Error(`Invalid record: ${record.fullText}`);
      }
    }

    consoleLine.innerHTML += " done.";
    return guards;
  }

  /**
   * Finds the product of the number of the guard that spends the most minutes asleep and the minute that this guards spends asleep the most (part 1) or the number of the guard that is asleep the most number of times at a single minute and that minute (part 2).
   * @param {number} part Puzzle part.
   * @param {string} input Puzzle input.
   * @param {boolean} visualization Enable visualization.
   * @returns {number} Product of the number of the guard that spends the most minutes asleep and the minute that this guards spends asleep the most (part 1) or the number of the guard that is asleep the most number of times at a single minute and that minute (part 2).
   */
  async solve(part, input, visualization) {
    try {
      this.isSolving = true;

      let guards = this.parse(input);

      let visConsole = new Console();
      if (visualization)
        this.visContainer.append(visConsole.container);

      // Sort minute/times asleep maps
      for (let guard of guards) {
        if (guard.minuteTimesAsleepMap.size == 0)
          guard.minuteTimesAsleepMap.set(0, 0);
        guard.minuteTimesAsleepMap = new Map([...guard.minuteTimesAsleepMap.entries()].sort((a, b) => b[1] - a[1]));
      }
      let selectedGuard;

      // Find the guard that spends the most minutes asleep and the minute that this guards spends asleep the most
      if (part == 1) {
        guards.sort((a, b) => b.totalNumberOfMinutesAsleep - a.totalNumberOfMinutesAsleep);
        if (guards.length > 1 && guards[0].totalNumberOfMinutesAsleep == guards[1].totalNumberOfMinutesAsleep)
          throw new Error(`Several guards are asleep for the same maximum total number of minutes`);
        selectedGuard = guards[0];
        let minuteTimesAsleepMapEntries = [...selectedGuard.minuteTimesAsleepMap];
        if (minuteTimesAsleepMapEntries.length > 1 && minuteTimesAsleepMapEntries[0][1] == minuteTimesAsleepMapEntries[1][1])
          throw new Error(`Guard ${selectedGuard.number} is asleep the same number of times at different minutes`);
      }
      
      // Find the guard that spends the most minutes asleep and the minute that this guards spends asleep the most
      else {
        guards.sort((a, b) => b.minuteTimesAsleepMap.entries().next().value[1] - a.minuteTimesAsleepMap.entries().next().value[1]);
        if (guards.length > 1 && guards[0].minuteTimesAsleepMap.entries().next().value[1] == guards[1].minuteTimesAsleepMap.entries().next().value[1])
          throw new Error(`Several guards are asleep at the same minute the same maximum total number of times`);
        selectedGuard = guards[0];
        let minuteTimesAsleepMapEntries = [...selectedGuard.minuteTimesAsleepMap];
        if (minuteTimesAsleepMapEntries.length > 1 && minuteTimesAsleepMapEntries[0][1] == minuteTimesAsleepMapEntries[1][1])
          throw new Error(`Guard ${selectedGuard.number} is asleep the same number of times at different minutes`);
      }

      if (visualization) {
        for (let guard of guards) {
          if (part == 1) {
            visConsole.addLine(`Guard <span${guard == selectedGuard ? " class='strongly-highlighted'" : ""}>${guard.number}</span> is asleep for `
              + `<span${guard == selectedGuard ? " class='highlighted'" : ""}>${guard.totalNumberOfMinutesAsleep}</span> `
              + `minute${guard.totalNumberOfMinutesAsleep == 1 ? "" : "s"}.`);
            visConsole.addLine(`At minute <span${guard == selectedGuard ? " class='strongly-highlighted'" : ""}>${guard.minuteTimesAsleepMap.entries().next().value[0]}</span> `
              + `the guard is asleep <span${guard == selectedGuard ? " class='highlighted'" : ""}>${guard.minuteTimesAsleepMap.entries().next().value[1]}</span> times.`);
          }
          else {
            visConsole.addLine(`Guard <span${guard == selectedGuard ? " class='strongly-highlighted'" : ""}>${guard.number}</span> `
              + `at minute <span${guard == selectedGuard ? " class='strongly-highlighted'" : ""}>${guard.minuteTimesAsleepMap.entries().next().value[0]}</span> `
              + `is asleep <span${guard == selectedGuard ? " class='highlighted'" : ""}>${guard.minuteTimesAsleepMap.entries().next().value[1]}</span> times.`);
          }
          visConsole.addLine();
        }
      }

      return selectedGuard.number * selectedGuard.minuteTimesAsleepMap.entries().next().value[0];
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
 * Puzzle date and time class.
 */
class DateTime {
  /**
   * @param {number} year Year.
   * @param {number} month Month.
   * @param {number} day Day.
   * @param {number} hour Hour.
   * @param {number} minute Minute.
   */
  constructor(year, month, day, hour, minute) {
    /**
     * Year.
     * @type {number}
     */
    this.year = year;
    /**
     * Month.
     * @type {number}
     */
    this.month = month;
    /**
     * Day.
     * @type {number}
     */
    this.day = day;
    /**
     * Hour.
     * @type {number}
     */
    this.hour = hour;
    /**
     * Minute.
     * @type {number}
     */
    this.minute = minute;
  }

  /**
   * Clones the date and time.
   * @returns {DateTime} Copy of the date and time.
   */
  clone() {
    return new DateTime(this.year, this.month, this.day, this.hour, this.minute);
  }

  /**
   * Returns 1 if a comes after b, 0 if a is equal to b and -1 if a comes before b.
   * @param {DateTime} a 
   * @param {DateTime} b 
   */
  static compare(a, b) {
    if (a.year < b.year) return -1;
    else if (a.year > b.year) return 1;
    else {
      if (a.month < b.month) return -1;
      else if (a.month > b.month) return 1;
      else {
        if (a.day < b.day) return -1;
        else if (a.day > b.day) return 1;
        else {
          if (a.hour < b.hour) return -1;
          else if (a.hour > b.hour) return 1;
          else {
            if (a.minute < b.minute) return -1;
            else if (a.minute > b.minute) return 1;
            else return 0;
          }
        }
      }
    }
  }
}

/**
 * Puzzle guard class.
 */
class Guard {
  /**
   * @param {number} number Number.
   */
  constructor(number) {
    /**
     * Number.
     * @type {number}
     */
    this.number = number;
    /**
     * Total number of minutes asleep.
     * @type {number}
     */
    this.totalNumberOfMinutesAsleep = 0;
    /**
     * Map with minute as a key and times asleep at that minute as a value.
     * @type {Map<number,number>}
     */
    this.minuteTimesAsleepMap = new Map();
  }
}