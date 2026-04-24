export function useAuth() {
  const logout = () => {
    localStorage.removeItem("token");
    // optional: remove cached user
    localStorage.removeItem("owner");
    window.location.href = "/login";
  };

  const getToken = () => localStorage.getItem("token");

  return { logout, getToken };
}
