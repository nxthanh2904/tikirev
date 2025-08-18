import type { PropertyDate } from "@prisma/client";

export const calculateOccupancyBasePoints = ({
  roomsOccupied,
  totalRooms,
}: Pick<PropertyDate, "roomsOccupied" | "totalRooms">) => {
  if (!roomsOccupied || !totalRooms) return 0;
  return (roomsOccupied / totalRooms) * 100;
};
