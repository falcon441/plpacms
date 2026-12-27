/** Opens the "add user" window on the users page, with the desk already filled in. */
export const newLoginUrl = (agency: string, crossing: string) => `/admin/people?${new URLSearchParams({ new: "1", agency, crossing })}`;
