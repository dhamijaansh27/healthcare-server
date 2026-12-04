const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function parseTimeToMinutes(timeStr) {
  if (typeof timeStr !== "string" || !TIME_PATTERN.test(timeStr.trim())) {
    return null;
  }
  const [hours, minutes] = timeStr.trim().split(":").map(Number);
  return hours * 60 + minutes;
}

export function formatMinutesTo12Hour(totalMinutes) {
  const hours24 = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const period = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${String(hours12).padStart(2, "0")}:${String(minutes).padStart(2, "0")} ${period}`;
}

export function formatMinutesTo24Hour(totalMinutes) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

/**
 * Build the list of time slots for a doctor, marking each slot as
 * "available", "booked", or "unavailable" (breaks / blocked slots).
 */
export function buildDoctorSlots(doctor, bookedTimesSet = new Set()) {
  if (!doctor || doctor.isAvailable === false) {
    return [];
  }

  const startMinutes = parseTimeToMinutes(doctor.availableStartTime || "09:00");
  const endMinutes = parseTimeToMinutes(doctor.availableEndTime || "17:00");
  const rawDuration = Number(doctor.slotDuration);
  const duration =
    Number.isFinite(rawDuration) && rawDuration >= 10 && rawDuration <= 240
      ? rawDuration
      : 30;

  if (startMinutes === null || endMinutes === null || startMinutes >= endMinutes) {
    return [];
  }

  const breakStart = parseTimeToMinutes(doctor.breakStartTime || "");
  const breakEnd = parseTimeToMinutes(doctor.breakEndTime || "");
  const hasBreak =
    breakStart !== null && breakEnd !== null && breakStart < breakEnd;

  const unavailableSet = new Set(
    Array.isArray(doctor.unavailableSlots) ? doctor.unavailableSlots : []
  );

  const slots = [];
  for (let current = startMinutes; current + duration <= endMinutes; current += duration) {
    const time = formatMinutesTo24Hour(current);
    const label = formatMinutesTo12Hour(current);
    const slotEnd = current + duration;

    const overlapsBreak =
      hasBreak && current < breakEnd && slotEnd > breakStart;

    let status = "available";
    if (bookedTimesSet.has(time)) {
      status = "booked";
    } else if (overlapsBreak || unavailableSet.has(time)) {
      status = "unavailable";
    }

    slots.push({
      time,
      label,
      status,
      available: status === "available"
    });
  }

  return slots;
}
