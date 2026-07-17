export const getCurrentUser = () => {
  return JSON.parse(localStorage.getItem("user"));
};

export const isAdmin = () => {
  const user = getCurrentUser();
  return user?.role_id === 1;
};
