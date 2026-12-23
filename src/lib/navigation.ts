import { Role } from "./types";

/**
 * Returns the default home route for a given user role.
 * admin              -> /admin/dashboard
 * mentor             -> /mentor/dashboard
 * industry_coordinator -> /dashboard  (reuses student home until dedicated page exists)
 * student            -> /dashboard
 */
export const getHomeRoute = (role: Role): string => {
  switch (role) {
    case "admin":
      return "/admin/dashboard";
    case "mentor":
      return "/mentor/dashboard";
    case "industry_coordinator":
      return "/dashboard";
    case "student":
    default:
      return "/dashboard";
  }
};
