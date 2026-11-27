import React from "react";
import { ApplicationStatus } from "../../types";

export const Badge: React.FC<{ status: ApplicationStatus | string }> = ({ status }) => {
  return (
    <span className={`badge badge-${status}`}>
      {status.replace(/_/g, " ")}
    </span>
  );
};
