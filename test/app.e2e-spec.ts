import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from '../src/app.module';

describe('App (e2e)', () => {
  it('AppModule should be defined', async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    expect(moduleFixture).toBeDefined();
  });
});
