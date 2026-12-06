import { ExerciseItem, LessonMeta } from '../types/curriculum';
import { StepSnapshot } from '../types/trace';

/**
 * 基于实际执行轨迹动态生成/校准微测验与 `quizTrigger` 自动暂停点：
 * - 预测题答案直接取自下一步状态变更或依赖来源，保证在任意自定义输入下 100% 准确
 * - 填表题答案直接取自真实计算出的 DP 表格单元格
 */
export function buildDynamicExercisesAndTriggers(
  lesson: LessonMeta,
  steps: StepSnapshot[],
  controls: Record<string, unknown>
): ExerciseItem[] {
  const resultExercises: ExerciseItem[] = lesson.exercises.map((e) => ({ ...e }));
  if (steps.length < 2) return resultExercises;

  // 1. 0-1 背包二维 DP：根据当前实际输入动态更新预测依赖格与填格数值题
  if (lesson.id === '14-1-dynamic-programming' && String(controls.dpStage ?? 'dp_2d') === 'dp_2d') {
    const candidateIdx = steps.findIndex(
      (s) =>
        s.semanticTag === 'dp_fill' &&
        s.scenes[0]?.kind === 'matrix' &&
        (s.scenes[0].dependencies?.length ?? 0) >= 2 &&
        Number(s.variables.find((v) => v.name === 'i')?.value ?? 0) >= 2
    );

    if (candidateIdx >= 1) {
      const targetStep = steps[candidateIdx];
      const prevStep = steps[candidateIdx - 1];
      const matrix = targetStep.scenes[0];
      if (matrix?.kind === 'matrix' && matrix.dependencies && matrix.dependencies.length >= 2) {
        const takeDep = matrix.dependencies[1].from; // [i-1, c-w]
        const iVal = Number(targetStep.variables.find((v) => v.name === 'i')?.value ?? 2);
        const cVal = Number(targetStep.variables.find((v) => v.name === 'c')?.value ?? 4);
        const wVal = Number(targetStep.variables.find((v) => v.name === 'wgt_i')?.value ?? 2);
        const resVal = String(targetStep.variables.find((v) => v.name === 'result')?.value ?? '16');

        const predId = `dyn-ex-${lesson.id}-predict`;
        const predEx: ExerciseItem = {
          id: predId,
          lessonId: lesson.id,
          type: 'predict_next_step',
          title: `预测下一步：dp[${iVal}][${cVal}] 状态依赖来源`,
          prompt: `即将计算 dp[${iVal}][${cVal}]（物品 ${iVal} 重量 w=${wVal}），若选择放入物品 ${iVal}，需要参考左上方哪个旧状态格？请在二维 DP 表格中点击它！`,
          triggerStepIndex: candidateIdx - 1,
          targetSceneId: 'dp-2d-table',
          expectedTargetId: `${takeDep[0]},${takeDep[1]}`,
          explanation: `物品 ${iVal} 重量为 ${wVal}，放入后剩余容量为 ${cVal} - ${wVal} = ${takeDep[1]}，因此依赖上一行状态 dp[${takeDep[0]}][${takeDep[1]}]！`,
        };

        prevStep.quizTrigger = {
          exerciseId: predId,
          prompt: predEx.prompt,
        };

        const manipEx: ExerciseItem = {
          id: `dyn-ex-${lesson.id}-manip`,
          lessonId: lesson.id,
          type: 'interactive_manipulation',
          title: `动手推演：计算 dp[${iVal}][${cVal}] 数值`,
          prompt: `根据当前输入与状态转移气泡，请问 dp[${iVal}][${cVal}] 最终应填入什么数值？`,
          manipulationMode: 'fill_dp_cell',
          manipulationData: {
            cellLabel: `dp[${iVal}][${cVal}]`,
            expectedValue: resVal,
          },
          explanation: targetStep.explanation,
        };

        const staticFill = resultExercises.filter((e) => e.type === 'code_fill');
        return [predEx, manipEx, ...staticFill];
      }
    }
  }

  // 2. 二分查找：动态计算首轮中点 m 作为预测题目标
  if (lesson.id === '10-1-binary-search') {
    const firstCmpIdx = steps.findIndex(
      (s) => s.semanticTag === 'compare' && s.variables.some((v) => v.name === 'm' && v.value !== '-')
    );
    if (firstCmpIdx >= 1) {
      const mStr = steps[firstCmpIdx].variables.find((v) => v.name === 'm')?.value ?? '0';
      const arrScene = steps[0]?.scenes.find((sc) => sc.kind === 'array');
      const len = arrScene?.kind === 'array' ? arrScene.items.length : 7;
      const predId = `dyn-ex-10-1-predict`;
      const predEx: ExerciseItem = {
        id: predId,
        lessonId: lesson.id,
        type: 'predict_next_step',
        title: '预测下一步：首轮二分中点下标',
        prompt: `当前有序数组长度为 ${len}，下一轮将定位哪一个下标作为中点 m？请直接点击画布中的对应格子！`,
        triggerStepIndex: 0,
        targetSceneId: 'bs-array',
        expectedTargetId: mStr,
        explanation: `根据当前区间边界，向下取整计算得到中点下标 m = ${mStr}。`,
      };
      steps[0].quizTrigger = { exerciseId: predId, prompt: predEx.prompt };
      return [predEx, ...resultExercises.filter((e) => e.id !== 'ex-10-1-predict')];
    }
  }

  // 3. 二叉树遍历：从第 1 个记录节点步骤自动派生预测题
  if (lesson.id === '07-1-binary-tree-traversal') {
    const firstVisitIdx = steps.findIndex(
      (s) => s.semanticTag === 'found' && s.scenes[0]?.kind === 'tree' && (s.scenes[0].traversalResult?.length ?? 0) === 1
    );
    if (firstVisitIdx >= 1) {
      const treeScene = steps[firstVisitIdx].scenes[0];
      if (treeScene?.kind === 'tree' && treeScene.traversalResult?.[0]) {
        const firstNode = treeScene.traversalResult[0];
        const predId = 'dyn-ex-07-1-predict';
        const predEx: ExerciseItem = {
          id: predId,
          lessonId: lesson.id,
          type: 'predict_next_step',
          title: '预测下一步：首个写入输出序列的节点',
          prompt: `在当前遍历模式下，第 1 个被写入输出序列的节点是哪一个？请直接点击树中的目标节点！`,
          triggerStepIndex: firstVisitIdx - 1,
          targetSceneId: 'bt-traversal',
          expectedTargetId: firstNode.id,
          explanation: `当前遍历顺序下，第一个满足记录时机的节点为 ${firstNode.label}。`,
        };
        steps[firstVisitIdx - 1].quizTrigger = { exerciseId: predId, prompt: predEx.prompt };
        return [predEx, ...resultExercises.filter((e) => e.id !== 'ex-07-1-predict')];
      }
    }
  }

  // 4. 其他核心专题通用“关键步自动暂停预测”（排序交换、图 BFS/DFS 访问、堆上浮/下沉等）
  const alreadyHasTrigger = steps.some((s) => Boolean(s.quizTrigger));
  if (!alreadyHasTrigger) {
    const keyIdx = steps.findIndex(
      (s, i) => i >= 1 && (s.semanticTag === 'swap' || s.semanticTag === 'found')
    );
    if (keyIdx >= 1) {
      const nextStep = steps[keyIdx];
      const prevStep = steps[keyIdx - 1];
      const scene = nextStep.scenes[0];
      if (scene?.kind === 'array' && scene.items.length > 0) {
        const swapIndices: string[] = [];
        const newlyDoneIndices: string[] = [];
        const fallbackDoneIndices: string[] = [];
        const prevScene = prevStep.scenes[0];

        scene.items.forEach((it, idx) => {
          if (it.state === 'swap') {
            swapIndices.push(String(idx));
          } else if (it.state === 'done') {
            fallbackDoneIndices.push(String(idx));
            const prevState = prevScene?.kind === 'array' ? prevScene.items[idx]?.state : undefined;
            if (prevState !== 'done') {
              newlyDoneIndices.push(String(idx));
            }
          }
        });

        const validTargets =
          swapIndices.length > 0
            ? swapIndices
            : newlyDoneIndices.length > 0
            ? newlyDoneIndices
            : fallbackDoneIndices;

        if (validTargets.length > 0) {
          const predId = `dyn-ex-${lesson.id}-step`;
          const isMulti = validTargets.length >= 2;
          const predEx: ExerciseItem = {
            id: predId,
            lessonId: lesson.id,
            type: 'predict_next_step',
            title: isMulti ? '预测下一步：即将参与交换/变化的元素' : '预测下一步：即将发生写入/状态落定',
            prompt: isMulti
              ? `观察当前指针与元素，下一步即将发生交换/状态变化，请点击参与该次变化的任意一个下标元素！`
              : `观察当前指针与元素，下一步哪个下标元素将率先发生状态变化（写入/交换/定位）？请点击画布格子！`,
            triggerStepIndex: keyIdx - 1,
            targetSceneId: scene.id,
            expectedTargetId: validTargets[0],
            expectedTargetIds: validTargets,
            explanation: nextStep.explanation,
          };
          prevStep.quizTrigger = { exerciseId: predId, prompt: predEx.prompt };
          return [predEx, ...resultExercises];
        }
      } else if (scene?.kind === 'graph') {
        const activeV = scene.vertices.find((v) => v.state === 'swap');
        if (activeV) {
          const predId = `dyn-ex-${lesson.id}-graph`;
          const predEx: ExerciseItem = {
            id: predId,
            lessonId: lesson.id,
            type: 'predict_next_step',
            title: '预测下一步：下一个访问顶点',
            prompt: `根据当前辅助队列/栈与 visited 状态，下一步将推进访问哪个顶点？请直接在图画布点击它！`,
            triggerStepIndex: keyIdx - 1,
            targetSceneId: scene.id,
            expectedTargetId: activeV.id,
            explanation: nextStep.explanation,
          };
          prevStep.quizTrigger = { exerciseId: predId, prompt: predEx.prompt };
          return [predEx, ...resultExercises];
        }
      }
    }
  }

  return resultExercises;
}
