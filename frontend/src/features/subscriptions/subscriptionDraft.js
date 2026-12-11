export function memberMap(subscription) {
    return Object.fromEntries(
        subscription.members.map((member) => [
            member.personId,
            {
                skirt: member.usesSkirt,
                paddle: member.usesPaddle,
                kayak: member.usesKayak,
            },
        ]),
    );
}

export function memberRequests(members) {
    return Object.entries(members).map(([personId, equipment]) => ({
        personId: Number(personId),
        usesSkirt: equipment.skirt,
        usesPaddle: equipment.paddle,
        usesKayak: equipment.kayak,
    }));
}

export function createEditDraft(subscription) {
    return {
        title: subscription.title || '',
        description: subscription.description || '',
        capacity: subscription.capacity,
        sessions: subscription.sessions.map((session) => ({
            id: session.id ?? null,
            key: `session-${session.id ?? session.startsAt}`,
            recorded: Boolean(session.attendanceRecorded),
            originalStartsAt: session.startsAt.slice(0, 16),
            date: session.startsAt.slice(0, 10),
            time: session.startsAt.slice(11, 16),
        })),
        members: memberMap(subscription),
    };
}

let newSessionCounter = 0;

export function newDraftSession(date, time = '19:00') {
    newSessionCounter += 1;
    return { id: null, key: `new-${newSessionCounter}`, recorded: false, originalStartsAt: null, date, time };
}

export const sessionMoved = (session) =>
    Boolean(session.originalStartsAt) && session.originalStartsAt !== `${session.date}T${session.time}`;

const localNow = () => {
    const date = new Date();
    const pad = (value) => String(value).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export function prepareSubscriptionEdit(subscription, draft, now = localNow()) {
    const metadata = { title: draft.title || null, description: draft.description || null };
    if (subscription.status === 'COMPLETED') return { values: metadata };
    const startsAt = draft.sessions.map((session) => `${session.date}T${session.time}`);
    const members = memberRequests(draft.members);
    const capacity = Number(draft.capacity);
    if (!startsAt.length || draft.sessions.some((session) => !session.date || !session.time)) {
        return { error: 'Добавьте хотя бы одну тренировку и заполните её дату и время.' };
    }
    if (new Set(startsAt).size !== startsAt.length)
        return { error: 'Дата и время тренировок не должны повторяться.' };
    if (draft.sessions.some((session) => session.recorded && sessionMoved(session) && `${session.date}T${session.time}` > now))
        return { error: 'Тренировку с отмеченными посещениями нельзя перенести на время, которое ещё не наступило.' };
    if (!members.length || members.length > capacity)
        return { error: `Количество участников не должно превышать вместимость: ${capacity}.` };
    const values = { ...metadata, startsAt, members, capacity };
    // Session ids let the server move an existing training together with its attendance.
    if (subscription.status === 'FINALIZED') values.sessionIds = draft.sessions.map((session) => session.id ?? null);
    return { values };
}
