
const request = require('supertest');
const app = require('../app');

describe('Authentication API', () => {

    test('GET /me should reject unauthenticated users', async () => {

        const response = await request(app)
            .get('/me');

        expect(response.statusCode).toBe(401);

    });

});
test('POST /login should reject missing credentials', async () => {

    const response = await request(app)
        .post('/login')
        .send({});

    expect(response.statusCode).toBe(400);

});

test('POST /login should reject invalid credentials', async () => {
    const response = await request(app)
        .post('/login')
        .send({
            email: 'wrong@example.com',
            password: 'WrongPassword123'
        });

    expect(response.statusCode).toBe(401);
});