// ---------------------------------------------------------------- //
// ARDUINO UNO/NANO ROBOT MOTOR CONTROL
// ---------------------------------------------------------------- //

// L298N Motor Driver Pins Configuration
// Motor A (Left)
int enA = 10; // PWM pin
int in1 = 9;  // Digital pin
int in2 = 8;  // Digital pin

// Motor B (Right)
int enB = 5;  // PWM pin
int in3 = 7;  // Digital pin
int in4 = 6;  // Digital pin

int currentSpeed = 255; // 0 to 255

void setup() {
  // Initialize Serial Communication with NodeMCU
  // MUST MATCH NodeMCU's Serial.begin() baud rate
  Serial.begin(115200);

  // Set motor pins as outputs
  pinMode(enA, OUTPUT);
  pinMode(in1, OUTPUT);
  pinMode(in2, OUTPUT);
  pinMode(enB, OUTPUT);
  pinMode(in3, OUTPUT);
  pinMode(in4, OUTPUT);

  // Ensure motors are initially off
  stopMotors();

  // Send a ready message (optional, can be useful for debugging)
  Serial.println("Arduino Robot Ready");
}

void loop() {
  // Check if NodeMCU has sent any command
  if (Serial.available() > 0) {
    // Read the incoming string until a newline character
    String command = Serial.readStringUntil('\n');
    command.trim(); // Remove any extra whitespace/carriage returns

    if (command.length() > 0) {
      handleCommand(command);
    }
  }
}

// Handle Movement Commands
void handleCommand(String cmd) {
  // Set speed
  analogWrite(enA, currentSpeed);
  analogWrite(enB, currentSpeed);

  if (cmd == "FORWARD") {
    digitalWrite(in1, HIGH);
    digitalWrite(in2, LOW);
    digitalWrite(in3, HIGH);
    digitalWrite(in4, LOW);
  } else if (cmd == "BACKWARD") {
    digitalWrite(in1, LOW);
    digitalWrite(in2, HIGH);
    digitalWrite(in3, LOW);
    digitalWrite(in4, HIGH);
  } else if (cmd == "LEFT") {
    digitalWrite(in1, LOW);
    digitalWrite(in2, HIGH);
    digitalWrite(in3, HIGH);
    digitalWrite(in4, LOW);
  } else if (cmd == "RIGHT") {
    digitalWrite(in1, HIGH);
    digitalWrite(in2, LOW);
    digitalWrite(in3, LOW);
    digitalWrite(in4, HIGH);
  } else if (cmd == "STOP") {
    stopMotors();
  }
}

void stopMotors() {
  digitalWrite(in1, LOW);
  digitalWrite(in2, LOW);
  digitalWrite(in3, LOW);
  digitalWrite(in4, LOW);
  analogWrite(enA, 0);
  analogWrite(enB, 0);
}
