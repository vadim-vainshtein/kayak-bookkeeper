export function createAccountActions({ api, submit }) {
    const changePassword = (event) => {
        event.preventDefault();
        const target = event.currentTarget;
        const form = new FormData(target);
        return submit(
            target,
            async () => {
                await api('/api/account/password', {
                    method: 'PUT',
                    body: JSON.stringify({ currentPassword: form.get('currentPassword'), newPassword: form.get('newPassword') }),
                });
            },
            'Пароль обновлён. На других устройствах нужно войти заново.',
        );
    };
    return { changePassword };
}
