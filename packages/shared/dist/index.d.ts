export type Role = "admin" | "editor" | "viewer";
export interface User {
    id: string;
    email: string;
    role: Role;
    createdAt: string;
    updatedAt: string;
}
export type MediaKind = "image" | "video";
export interface MediaAsset {
    id: string;
    ownerId: string;
    kind: MediaKind;
    filename: string;
    r2Key: string;
    contentType: string;
    sizeBytes: number;
    durationSeconds?: number;
    createdAt: string;
    updatedAt: string;
}
export interface PlaylistItem {
    id: string;
    playlistId: string;
    mediaId: string;
    durationSeconds: number;
    order: number;
    createdAt?: string;
    updatedAt?: string;
}
export interface Playlist {
    id: string;
    ownerId: string;
    name: string;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
    items: PlaylistItem[];
}
export interface Schedule {
    id: string;
    playlistId: string;
    deviceId: string;
    startAt: string;
    endAt: string | null;
}
export interface Device {
    id: string;
    name: string;
    isActive: boolean;
    lastSeenAt: string | null;
    createdAt: string;
    updatedAt: string;
}
export interface SignedUpload {
    uploadUrl: string;
    assetId: string;
    fields?: Record<string, string>;
}
export interface PlaylistResponse {
    playlist: Playlist;
    media: Record<string, MediaAsset>;
}
export interface DeviceEvent {
    id?: string;
    type: "PLAYLIST_UPDATED" | "HEARTBEAT";
    deviceId: string;
    playlistId?: string;
    timestamp: string;
}
