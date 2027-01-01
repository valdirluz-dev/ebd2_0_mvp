package br.com.ebd2.badge.dto;

import java.util.UUID;

public record BadgeAlunoResponse(UUID id, String nome, String imagemUrl) {
}
