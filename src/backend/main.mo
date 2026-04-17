import Iter "mo:core/Iter";
import Map "mo:core/Map";
import Time "mo:core/Time";
import Text "mo:core/Text";
import Runtime "mo:core/Runtime";
import Nat "mo:core/Nat";
import Array "mo:core/Array";
import Order "mo:core/Order";

actor {
  type PinId = Nat;

  type Pin = {
    id : PinId;
    title : Text;
    description : Text;
    latitude : Float;
    longitude : Float;
    createdAt : Time.Time;
  };

  type PinInput = {
    title : Text;
    description : Text;
    latitude : Float;
    longitude : Float;
  };

  module Pin {
    public func compare(pin1 : Pin, pin2 : Pin) : Order.Order {
      Nat.compare(pin1.id, pin2.id);
    };
  };

  var nextPinId = 0;

  func generatePinId() : PinId {
    let id = nextPinId;
    nextPinId += 1;
    id;
  };

  let pins = Map.empty<PinId, Pin>();

  public shared ({ caller }) func createPin(input : PinInput) : async PinId {
    let id = generatePinId();

    let pin : Pin = {
      input with
      id;
      createdAt = Time.now();
    };

    pins.add(id, pin);
    id;
  };

  public query ({ caller }) func readPin(id : PinId) : async Pin {
    switch (pins.get(id)) {
      case (null) { Runtime.trap("Pin not found") };
      case (?pin) { pin };
    };
  };

  public shared ({ caller }) func updatePin(id : PinId, input : PinInput) : async () {
    switch (pins.get(id)) {
      case (null) { Runtime.trap("Pin not found") };
      case (?existingPin) {
        let updatedPin : Pin = {
          input with
          id = existingPin.id;
          createdAt = existingPin.createdAt;
        };
        pins.add(id, updatedPin);
      };
    };
  };

  public shared ({ caller }) func deletePin(id : PinId) : async () {
    if (not pins.containsKey(id)) {
      Runtime.trap("Pin not found");
    };
    pins.remove(id);
  };

  public query ({ caller }) func listPins() : async [Pin] {
    pins.values().toArray().sort();
  };
};
