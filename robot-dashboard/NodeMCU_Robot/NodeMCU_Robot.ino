#include <ESP8266WiFi.h>
#include <WebSocketsServer.h>

// ---------------------------------------------------------------- //
// CONFIGURATION
// ---------------------------------------------------------------- //
const char* ssid = "Robot_Network";          // Name of the Robot's Wi-Fi network
const char* password = "robotpassword";      // Password for the Robot's Wi-Fi network (min 8 characters)

WebSocketsServer webSocket = WebSocketsServer(81);

void setup() {
  // Initialize Serial interface to communicate with Arduino
  // 115200 is used for both debugging messages and Arduino communication
  Serial.begin(115200);

  // Start Access Point
  Serial.println();
  Serial.println("Starting Access Point...");
  WiFi.softAP(ssid, password);

  Serial.println("");
  Serial.println("Access Point Started!");
  Serial.print("ROBOT IP ADDRESS: ");
  Serial.println(WiFi.softAPIP());
  Serial.println("Connect to the Robot's Wi-Fi network, then enter this IP in your web dashboard.");

  // Start WebSocket Server
  webSocket.begin();
  webSocket.onEvent(webSocketEvent);
  Serial.println("WebSocket server started on port 81");
}

void loop() {
  webSocket.loop(); // Handle WebSocket events continuously
}

// WebSocket Event Handler
void webSocketEvent(uint8_t num, WStype_t type, uint8_t * payload, size_t length) {
  if (type == WStype_TEXT) {
    // Cast payload as char* and save to String object
    String message = (char*)payload;
    
    // Send the received command directly over Serial to the connected Arduino
    Serial.println(message);
    
    // A tiny delay to make sure string transmits cleanly
    delay(10);
  }
}
