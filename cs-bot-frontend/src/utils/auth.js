export const saveUserAccount = (user) => {
  if (!user) return;
  const { role, ...rest } = user;
  // Encode data selain role agar tidak mudah dibaca/diubah di localStorage
  const payload = btoa(encodeURIComponent(JSON.stringify(rest)));
  localStorage.setItem('userAccount', JSON.stringify({ role, _p: payload }));
};

export const getUserAccount = () => {
  try {
    const data = JSON.parse(localStorage.getItem('userAccount') || '{}');
    if (data._p) {
      const rest = JSON.parse(decodeURIComponent(atob(data._p)));
      return { role: data.role, ...rest };
    }
    return data; // Fallback jika format lama
  } catch (e) {
    return {};
  }
};
