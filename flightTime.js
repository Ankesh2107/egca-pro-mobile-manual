// Block time between two HH:MM values. An arrival earlier than the departure is the next day.
export const calcDur = (dep, arr) => {
  if (!dep || !arr) return '—';
  const [dh, dm] = dep.split(':').map(Number);
  const [ah, am] = arr.split(':').map(Number);
  let depM = dh * 60 + dm, arrM = ah * 60 + am;
  if (arrM < depM) arrM += 1440;
  const tot = arrM - depM;
  return String(Math.floor(tot / 60)).padStart(2, '0') + ':' + String(tot % 60).padStart(2, '0');
};

export const formatTime = (value) => {
  const v = value.replace(/\D/g, '').slice(0, 4); 
  if (v.length >= 3) return `${v.slice(0, 2)}:${v.slice(2)}`;
  return v;
};

export const formatDate = (value) => {
  const v = value.replace(/\D/g, '').slice(0, 8); 
  if (v.length >= 5) return `${v.slice(0, 2)}/${v.slice(2, 4)}/${v.slice(4)}`;
  if (v.length >= 3) return `${v.slice(0, 2)}/${v.slice(2)}`;
  return v;
};
