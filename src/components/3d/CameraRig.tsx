"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import gsap from "gsap";
import type { CoachSchema, SeatBlueprint } from "@/lib/coachSchemas";
import type { CameraPreset } from "@/types/railway";
import type { CanvasViewScope } from "@/store/useSeatStore";
import type { FullTrainCameraMode } from "./FullTrainScene";

interface CameraRigProps {
  viewScope: CanvasViewScope;
  hasFullTrain: boolean;
  fullTrainCameraMode: FullTrainCameraMode;
  preset: CameraPreset;
  schema: CoachSchema;
  activeSeatBlueprint?: SeatBlueprint;
  activeCoachZ: number;
  trainMidZ: number;
  interiorYOffset?: number;
  isServiceCoach?: boolean;
}

export function CameraRig({
  viewScope,
  hasFullTrain,
  fullTrainCameraMode,
  preset,
  schema,
  activeSeatBlueprint,
  activeCoachZ,
  trainMidZ,
  interiorYOffset = 0,
  isServiceCoach = false,
}: CameraRigProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const tweenRef = useRef<gsap.core.Tween | null>(null);
  const lastTargetKeyRef = useRef<string>("");
  const userInteractedRef = useRef(false);
  const prevHasFullTrainRef = useRef(hasFullTrain);
  const { camera, gl } = useThree();

  // Cancel any active camera flight the instant the user touches, drags, or wheels the canvas
  useEffect(() => {
    const dom = gl.domElement;
    const cancelFlight = () => {
      userInteractedRef.current = true;
      if (tweenRef.current) {
        tweenRef.current.kill();
        tweenRef.current = null;
        const controls = controlsRef.current;
        if (controls) {
          controls.enabled = true;
          controls.enableDamping = true;
          controls.update();
        }
      }
    };

    dom.addEventListener("pointerdown", cancelFlight, { passive: true });
    dom.addEventListener("wheel", cancelFlight, { passive: true });
    dom.addEventListener("touchstart", cancelFlight, { passive: true });
    return () => {
      dom.removeEventListener("pointerdown", cancelFlight);
      dom.removeEventListener("wheel", cancelFlight);
      dom.removeEventListener("touchstart", cancelFlight);
    };
  }, [gl]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    const targetKey = [
      viewScope,
      hasFullTrain ? 1 : 0,
      viewScope === "FULL_TRAIN" ? fullTrainCameraMode : preset,
      activeSeatBlueprint?.seatNumber ?? 0,
      Math.round(activeCoachZ * 10),
      Math.round(trainMidZ * 10),
      Math.round(interiorYOffset * 100),
      isServiceCoach ? 1 : 0,
    ].join(":");

    if (lastTargetKeyRef.current === targetKey) return;
    const isInitialMount = lastTargetKeyRef.current === "";
    const justLoadedTrain = !prevHasFullTrainRef.current && hasFullTrain;
    prevHasFullTrainRef.current = hasFullTrain;
    lastTargetKeyRef.current = targetKey;

    let endPosTuple: [number, number, number];
    let endTargetTuple: [number, number, number];

    if (viewScope === "FULL_TRAIN") {
      if (fullTrainCameraMode === "LOCO_FRONT") {
        endPosTuple = [-11.5, 4.4, -14.2];
        endTargetTuple = [0, 1.35, 2.5];
      } else if (fullTrainCameraMode === "TRAIN_OVERVIEW") {
        endPosTuple = [34, 21, trainMidZ - 36];
        endTargetTuple = [0, 1.2, trainMidZ];
      } else {
        endPosTuple = [-14.2, 5.8, activeCoachZ - 12.2];
        endTargetTuple = [-0.4, 1.25, activeCoachZ];
      }
    } else if (isServiceCoach) {
      endPosTuple = [9.5, 6.6, activeCoachZ + 10.5];
      endTargetTuple = [0, 1.0, activeCoachZ];
    } else if (preset === "AISLE_WALK") {
      endPosTuple = [
        schema.aisleX,
        1.56 + interiorYOffset,
        activeCoachZ - (schema.totalBays * schema.bayLength) / 2 + 0.8,
      ];
      endTargetTuple = [
        schema.aisleX,
        1.24 + interiorYOffset,
        activeCoachZ + (schema.totalBays * schema.bayLength) / 4,
      ];
    } else if (preset === "FOCUS_SEAT" && activeSeatBlueprint) {
      endPosTuple = [
        activeSeatBlueprint.cameraFocusPos[0],
        activeSeatBlueprint.cameraFocusPos[1] + interiorYOffset,
        activeSeatBlueprint.cameraFocusPos[2] + activeCoachZ,
      ];
      endTargetTuple = [
        activeSeatBlueprint.cameraLookAt[0],
        activeSeatBlueprint.cameraLookAt[1] + interiorYOffset,
        activeSeatBlueprint.cameraLookAt[2] + activeCoachZ,
      ];
    } else if (preset === "FIRST_PERSON_POV" && activeSeatBlueprint) {
      endPosTuple = [
        activeSeatBlueprint.cameraFirstPersonPos[0],
        activeSeatBlueprint.cameraFirstPersonPos[1] + interiorYOffset,
        activeSeatBlueprint.cameraFirstPersonPos[2] + activeCoachZ,
      ];
      endTargetTuple = [
        activeSeatBlueprint.firstPersonLookAt[0],
        activeSeatBlueprint.firstPersonLookAt[1] + interiorYOffset,
        activeSeatBlueprint.firstPersonLookAt[2] + activeCoachZ,
      ];
    } else {
      endPosTuple = [10.5, 8.6 + interiorYOffset, activeCoachZ + 11.2];
      endTargetTuple = [0, 0.85 + interiorYOffset, activeCoachZ];
    }

    const endPos = new THREE.Vector3(...endPosTuple);
    const endTarget = new THREE.Vector3(...endTargetTuple);

    if (tweenRef.current) {
      tweenRef.current.kill();
      tweenRef.current = null;
    }

    if (isInitialMount || (justLoadedTrain && !userInteractedRef.current)) {
      camera.position.copy(endPos);
      controls.target.copy(endTarget);
      controls.enabled = true;
      controls.enableDamping = true;
      controls.update();
      return;
    }

    const startPos = camera.position.clone();
    const startTarget = controls.target.clone();
    const travelDistance = startPos.distanceTo(endPos);

    if (travelDistance < 0.05 && startTarget.distanceTo(endTarget) < 0.05) {
      return;
    }

    // Parabolic fly-over arc when traveling across coaches so camera never clips through walls/roofs
    const arcLift =
      travelDistance > 10 ? Math.min(10, (travelDistance - 10) * 0.12) : 0;
    const duration = Math.min(1.15, Math.max(0.55, 0.55 + travelDistance * 0.006));

    const proxy = { t: 0 };
    controls.enabled = false;
    controls.enableDamping = false;

    tweenRef.current = gsap.to(proxy, {
      t: 1,
      duration,
      ease: "power3.inOut",
      onUpdate: () => {
        const t = proxy.t;
        camera.position.lerpVectors(startPos, endPos, t);
        if (arcLift > 0) {
          camera.position.y += Math.sin(t * Math.PI) * arcLift;
        }
        controls.target.lerpVectors(startTarget, endTarget, t);
        camera.lookAt(controls.target);
      },
      onComplete: () => {
        controls.enabled = true;
        controls.enableDamping = true;
        controls.update();
        tweenRef.current = null;
      },
    });
  }, [
    viewScope,
    hasFullTrain,
    fullTrainCameraMode,
    preset,
    activeSeatBlueprint,
    activeCoachZ,
    trainMidZ,
    interiorYOffset,
    isServiceCoach,
    schema.aisleX,
    schema.totalBays,
    schema.bayLength,
    camera,
  ]);

  useEffect(() => {
    return () => {
      if (tweenRef.current) {
        tweenRef.current.kill();
      }
    };
  }, []);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.09}
      rotateSpeed={0.85}
      zoomSpeed={1.0}
      panSpeed={0.9}
      screenSpacePanning
      minDistance={viewScope === "COACH_INTERIOR" ? 0.35 : 4.5}
      maxDistance={viewScope === "FULL_TRAIN" ? 160 : 34}
      maxPolarAngle={
        viewScope === "COACH_INTERIOR" ? Math.PI * 0.88 : Math.PI * 0.485
      }
    />
  );
}
