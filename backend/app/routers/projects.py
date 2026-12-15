from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from app.database.connection import get_db
from app.models.domain import Project, Vote, AuditLog
from app.models.user import User
from app.schemas.domain import ProjectCreate, ProjectOut, VoteRequest
from app.services.auth_service import current_user
router = APIRouter(prefix='/projects', tags=['Projects'])
@router.get('/', response_model=list[ProjectOut])
def list_projects(db: Session = Depends(get_db), user: User = Depends(current_user)):
    return db.scalars(select(Project).order_by(Project.id.desc())).all()
@router.post('/', response_model=ProjectOut, status_code=201)
def create_project(body: ProjectCreate, db: Session = Depends(get_db), user: User = Depends(current_user)):
    project = Project(name=body.name, description=body.description, owner_id=user.id)
    db.add(project); db.flush(); db.add(AuditLog(user_id=user.id, event='Project created', category='Projects',status='Success'))
    db.commit(); db.refresh(project); return project
@router.post('/vote')
def vote(body: VoteRequest, db: Session = Depends(get_db), user: User = Depends(current_user)):
    if db.get(Project, body.project_id) is None: raise HTTPException(404, 'Project not found')
    db.add(Vote(user_id=user.id, project_id=body.project_id))
    db.add(AuditLog(user_id=user.id, event='Vote cast', category='Projects', status='Success'))
    try: db.commit()
    except IntegrityError:
        db.rollback(); raise HTTPException(409,'Already voted for this project')
    return {'status':'accepted', 'project_id':body.project_id}
