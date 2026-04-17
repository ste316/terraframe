import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface Pin {
    id: PinId;
    latitude: number;
    title: string;
    createdAt: Time;
    description: string;
    longitude: number;
}
export interface PinInput {
    latitude: number;
    title: string;
    description: string;
    longitude: number;
}
export type PinId = bigint;
export type Time = bigint;
export interface backendInterface {
    createPin(input: PinInput): Promise<PinId>;
    deletePin(id: PinId): Promise<void>;
    listPins(): Promise<Array<Pin>>;
    readPin(id: PinId): Promise<Pin>;
    updatePin(id: PinId, input: PinInput): Promise<void>;
}
