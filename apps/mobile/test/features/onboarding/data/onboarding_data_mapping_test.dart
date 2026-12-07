import 'package:flutter_test/flutter_test.dart';

import 'package:warding/features/onboarding/data/mappers/team_mapper.dart';
import 'package:warding/features/onboarding/data/models/team_dto.dart';
import 'package:warding/features/onboarding/domain/league.dart';
import 'package:warding/features/onboarding/domain/team.dart';

void main() {
  group('TeamDto.fromJson', () {
    test('값을 그대로 담는다', () {
      final dto = TeamDto.fromJson({
        'id': 5,
        'name': 'Hanwha Life Esports',
        'code': 'HLE',
        'imageUrl': 'https://img/hle.png',
      });

      expect(dto.id, 5);
      expect(dto.name, 'Hanwha Life Esports');
      expect(dto.code, 'HLE');
      expect(dto.imageUrl, 'https://img/hle.png');
    });

    test('문자열이 null 이거나 없으면 빈 문자열이다', () {
      final dto = TeamDto.fromJson({'id': 1, 'name': null});

      expect(dto.name, '');
      expect(dto.code, '');
      expect(dto.imageUrl, '');
    });

    test('id 가 없으면 파싱 예외가 난다', () {
      expect(() => TeamDto.fromJson({'name': 'x'}), throwsA(isA<TypeError>()));
    });
  });

  group('TeamMapper', () {
    test('toDomain 은 필드를 그대로 옮긴다', () {
      final team = TeamMapper.toDomain(
        const TeamDto(id: 2, name: 'Gen.G', code: 'GEN', imageUrl: 'u'),
      );

      expect(team.id, 2);
      expect(team.name, 'Gen.G');
      expect(team.code, 'GEN');
      expect(team.imageUrl, 'u');
    });

    test('listToDomain 은 순서를 지킨 새 리스트를 만든다', () {
      final teams = TeamMapper.listToDomain(const [
        TeamDto(id: 3, name: 'c', code: 'C', imageUrl: ''),
        TeamDto(id: 1, name: 'a', code: 'A', imageUrl: ''),
      ]);

      expect(teams.map((t) => t.id), [3, 1]);
      teams.add(const Team(id: 9, name: '', code: '', imageUrl: ''));
      expect(teams.length, 3);
    });

    test('빈 입력은 빈 리스트다', () {
      expect(TeamMapper.listToDomain(const []), isEmpty);
    });
  });

  group('Team 로컬 저장 직렬화', () {
    test('toJson 과 fromStorage 가 왕복한다', () {
      const team = Team(id: 4, name: 'KT Rolster', code: 'KT', imageUrl: 'i');

      final restored = Team.fromStorage(team.toJson());

      expect(team.toJson(), {
        'id': 4,
        'name': 'KT Rolster',
        'code': 'KT',
        'imageUrl': 'i',
      });
      expect(restored.id, 4);
      expect(restored.name, 'KT Rolster');
      expect(restored.code, 'KT');
      expect(restored.imageUrl, 'i');
    });

    test('fromStorage 는 문자열이 없으면 빈 문자열로 채운다', () {
      final team = Team.fromStorage({'id': 1});

      expect(team.name, '');
      expect(team.code, '');
      expect(team.imageUrl, '');
    });
  });

  group('League.fromJson', () {
    test('값을 채운다', () {
      final league = League.fromJson({
        'name': 'LCK',
        'regionName': '대한민국',
        'imageUrl': 'u',
      });

      expect(league.name, 'LCK');
      expect(league.regionName, '대한민국');
      expect(league.imageUrl, 'u');
    });

    test('없거나 null 이면 빈 문자열이다', () {
      final league = League.fromJson({'name': null});

      expect(league.name, '');
      expect(league.regionName, '');
      expect(league.imageUrl, '');
    });
  });
}
