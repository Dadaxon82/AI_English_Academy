package com.dadaxon.aienglishacademy.domain

import com.dadaxon.aienglishacademy.data.AppData
import com.dadaxon.aienglishacademy.data.DailyPlanDay
import com.dadaxon.aienglishacademy.data.Skills

/**
 * Yo'ldagi qadam bajarilganmi — veb `src/lib/stepProgress.ts` bilan BIR XIL qoida:
 *  - bo'lim darsi natijasi yozilgan (`passedTests["step:<kun>:<ko'nikma>"]`, vebdan keladi);
 *  - mashqli qadam: har bir mashq kamida bir marta to'g'ri yechilgan;
 *  - yozish/gapirish: shu topshiriqqa javob saqlangan;
 *  - kun testi: faqat kun yakunlanganda.
 */
fun stepDoneChecker(data: AppData): (ChainStep, DailyPlanDay) -> Boolean {
    val solved = data.attempts.filter { it.correct }.mapTo(HashSet()) { baseExerciseId(it.exerciseId) }
    val wrote = data.writing.mapTo(HashSet()) { it.taskId }
    val spoke = data.speaking.mapTo(HashSet()) { it.taskId }
    return check@{ step, day ->
        if (day.id in data.path.completedDays) return@check true
        if (step.isTest) return@check false
        if (data.path.passedTests.containsKey("step:${day.id}:${step.skill}")) return@check true
        val items = day.sections.firstOrNull { it.skill == step.skill }?.itemIds.orEmpty()
        when (step.skill) {
            Skills.WRITING -> items.any { it in wrote }
            Skills.SPEAKING -> items.any { it in spoke }
            else -> step.exerciseIds.isNotEmpty() && step.exerciseIds.all { it in solved }
        }
    }
}
