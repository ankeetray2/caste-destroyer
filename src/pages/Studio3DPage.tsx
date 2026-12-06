import React from "react";
import { SiegeViewport3D } from "../components/SiegeViewport3D";

export const Studio3DPage: React.FC = () => {
  return (
    <div className="h-[calc(100vh-61px)] w-full overflow-hidden bg-[#0B0F14]">
      <SiegeViewport3D initialKingdom="royal_kingdom" />
    </div>
  );
};
