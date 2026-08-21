export class InputError extends Error {
  constructor(message) {
    super(message);
    this.name = "InputError";
    this.exitCode = 2;
  }
}

export class SchedulingError extends Error {
  constructor(message) {
    super(message);
    this.name = "SchedulingError";
    this.exitCode = 3;
  }
}
